'use client';

import twinBoards from './twin-rhinos.json';
import Link from 'next/link';
import { PointerEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import layoutsData from '../../public/reference/11th-edition/data/event-layouts.json';
import daemons from '../../armies/daemons-2000.json';
import { defaultBoard, deployment } from './daemons';
import { mapPage, openingFor, openingKey, openingUrl } from './openings';
import './wings.css';
import necrons from '../../armies/necrons-2000.json';
import thousandSons from '../../armies/thousand-sons-2000.json';
import { rosterUnitId, setArmyReserve, type Army } from './army-utils';
import deploymentPlans from '../../public/reference/11th-edition/plans/index.json';
import {refitWings,updateWingEstimate} from './wing-defaults';
import DeepStrikeOverlay from './DeepStrikeOverlay';
import RotationArrows from './RotationArrows';
import TerrainVisibility, { WingControls, WingOutlines } from './TerrainVisibility';
import MapAuditOverlay from './MapAuditOverlay';
import InfiltrateOverlay from './InfiltrateOverlay';
import PlanManager from './PlanManager';
import {pivotEndpoints,type PivotLine} from './pivot-utils';
import EnemyModels from './EnemyModels';
import {stageGroup} from './staging';
import {opponentLists,spawnOpponents,type OpponentUnit} from './opponent-utils';
import {applyThreatRules} from './threat-rules';
import ThreatCalculator from './ThreatCalculator';
import ThreatOverlay from './ThreatOverlay';
import ThreatPercentile from './ThreatPercentile';
import MeasuredArrow from './MeasuredArrow';
import {defaultThreat,type ThreatSettings} from './threat-utils';
import {validatePlan,correctThousandSonsRoster,type PlanFile} from './plan-files';
import { projectedSize, rotateSelection, coherencyIssues, coherencyMeasurements, constrainMove, MM_PER_INCH, moveSelectedUnitsToDeepStrike, placeUnitLabels, TABLE_HEIGHT, TABLE_WIDTH, type PlannerMarker } from './planner-utils';

const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? '';
const referenceRoot = `${basePath}/reference/11th-edition`;
const dispositions = [...new Set(layoutsData.layouts.flatMap((layout) => [layout.attacker.forceDisposition, layout.defender.forceDisposition]))];

function dispositionId(value: string) {
  return value.toLowerCase().replaceAll(' ', '-');
}

type Side = 'blue' | 'red';
type BaseMarker = PlannerMarker;

type SightLine = {
  label: string;
  from: [number, number];
  to: [number, number];
  clear: boolean;
  blockedAt: [number, number] | null;
};

type PlannerImport = {
  schemaVersion: number;
  name: string;
  layoutId: string;
  intent?: string;
  markers: Array<Omit<BaseMarker, 'x' | 'y'> & { x: number; y: number }>;
  deepStrikeMarkers?: Array<Omit<BaseMarker, 'x' | 'y'> & { x: number; y: number }>;
  sightLines?: SightLine[];
};

type MarkupPath = {
  kind?: 'arrow';
  id: number;
  color: string;
  points: Array<{ x: number; y: number }>;
};

type SavedPlanner = {
  rosterRevision?:number;
  markers: BaseMarker[];
  deepStrikeMarkers?: BaseMarker[];
  planName: string;
  planIntent?: string;
  sightLines: SightLine[];
  markupPaths: MarkupPath[];
  pivotLines?: PivotLine[];
  side?: Side;
  visibilityEnabled?: boolean;
  screenEnabled?: boolean;
  screenSide?: Side;
  screenRange?: 6 | 8;
  measureEnabled?: boolean;
  movementEnabled?: boolean;
  boundedMoveEnabled?: boolean;
  markupEnabled?: boolean;
  markupColor?: string;
  auditEnabled?: boolean;
  infiltrateEnabled?: boolean;
  measurement?: null | { start: { x: number; y: number }; end: { x: number; y: number } };
  selectedIds?: number[];
  savedAt?: string;
  threatSettings?:ThreatSettings;
  threatEnabled?:boolean;
};

function dimensions(widthMm: number, heightMm: number) {
  return widthMm === heightMm ? `${widthMm}mm` : `${widthMm}×${heightMm}mm`;
}

function clamp(value: number, minimum: number, maximum: number) {
  return Math.min(maximum, Math.max(minimum, value));
}

function currentOpponent(models:PlannerMarker[]){
  const group=models.findLast(m=>m.rosterUnitId?.includes(':'))?.rosterUnitId?.split(':')[0];
  return opponentLists.find(l=>l.id===group)?.id??'joe';
}

export default function DeploymentPlanner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const requestedArmy = searchParams.get('army');
  const requestedOpponent=opponentLists.find(l=>l.id===searchParams.get('opponent'))?.id;
  const armyId = requestedArmy==='necrons' || requestedArmy==='thousand-sons' ? requestedArmy : 'daemons';
  const armyData: Army = armyId === 'necrons' ? necrons : armyId==='daemons' ? daemons : thousandSons;
  const requestedId = searchParams.get('layout');
  const layout = layoutsData.layouts.find(({ id }) => id === requestedId) ?? (armyId === 'daemons' ? layoutsData.layouts.find(l=>l.id===defaultBoard)! : armyId === 'thousand-sons' ? layoutsData.layouts.find(l=>l.id==='purge-the-foe-vs-priority-assets-a')! : layoutsData.layouts[0]);
  const requestedFirst = dispositions.find((name) => dispositionId(name) === searchParams.get('first'));
  const requestedSecond = dispositions.find((name) => dispositionId(name) === searchParams.get('second'));
  const study = armyId==='daemons' ? openingFor(layout.id) : undefined;
  const vsVotann = study === 'votann';
  const reserveGuo = vsVotann && searchParams.get('opening') === 'guns';
  const opponentName = vsVotann ? (reserveGuo ? 'Yaegirs · heavy fire' : 'Yaegirs') : 'Custodes';
  const firstDisposition = requestedFirst ?? layout.attacker.forceDisposition;
  const secondDisposition = requestedSecond ?? layout.defender.forceDisposition;
  const bundledPlan = armyId === 'necrons' ? deploymentPlans.plans.find(({ layoutId }) => layoutId === layout.id) : undefined;
  const twinMap = armyId==='daemons' && layout.id===twinBoards.deploy.layoutId;
  const twinKey = twinMap ? Object.keys(twinBoards).find(k=>k===searchParams.get('twin')) as keyof typeof twinBoards | undefined : undefined;
  const twin = useMemo(()=>twinKey ? validatePlan(twinBoards[twinKey]) : undefined,[twinKey]);
  const previousTwin = !!twinKey && ['1','2','3','4'].includes(searchParams.get('previous') ?? '');
  const earlierKey = twinKey ? `deployment-planner:v3:daemons:${layout.id}:twin:${twinKey}` : '';
  const priorKey = earlierKey.replace(':twin:', ':twin-v2:');
  const [hasPrior, setHasPrior] = useState(false);
  const [hasThird, setHasThird] = useState(false);
  const [hasFourth, setHasFourth] = useState(false);
  const [hasEarlier, setHasEarlier] = useState(false);
  const thirdKey = earlierKey.replace(':twin:', ':twin-v3:');
  const fourthKey = earlierKey.replace(':twin:', ':twin-v4:');
  const stagedOpening = !!twinKey && ['table', 'tablescout', 'tablehold', 'mass', 'masshit', 'masshero',
    'auditgap', 'sololift', 'leftwing', 'darkmaster', 'rightwing', 'oneskar', 'allcharges',
    'bothshift', 'doublelift', 'doublefirst', 'doubleall', 'tableang', 'anghold', 'angmass',
    'angslam', 'anganswer', 'angloss', 'angpick', 'angcounter', 'angreturn', 'angcommit',
    'foemass', 'foelift', 'foereply', 'foedrop', 'foehit', 'foethen', 'doubletag'].includes(twinKey);
  const twinStorage = previousTwin
    ? [earlierKey, priorKey, thirdKey, fourthKey][Number(searchParams.get('previous')) - 1]
    : stagedOpening ? earlierKey.replace(':twin:', ':twin-v5:') : fourthKey;
  const storageKey = twinKey ? twinStorage : study ? openingKey(layout.id,reserveGuo) : armyId === 'necrons' ? `deployment-planner:v2:${layout.id}` : `deployment-planner:v3:${armyId}:${layout.id}`;
  const page = String(layout.pdfPage).padStart(2, '0');
  const art = study ? mapPage(layout.id,page) : page;
  const currentC = vsVotann && page==='23';
  const mapUrl = currentC ? basePath+'/daemons-votann/c.svg' : referenceRoot+'/maps/layout-'+art+'.jpg';
  const maskUrl = currentC ? basePath+'/daemons-votann/c-mask.svg' : referenceRoot+'/terrain-masks/layout-'+art+'.png';
  const boardRef = useRef<HTMLDivElement>(null);
  const nextId = useRef(1);
  const nextMarkupId = useRef(1);
  const dragId = useRef<number | null>(null);
  const dragOrigin = useRef<{
    id: number;
    x: number;
    y: number;
    grab: {x:number;y:number};
    markers: PlannerMarker[];
  } | null>(null);
  const measureDrag = useRef(false);
  const [pivotEnabled,setPivotEnabled]=useState(false);
  const [pivotLines,setPivotLines]=useState<PivotLine[]>([]);
  const [selectedPivot,setSelectedPivot]=useState<number|null>(null);
  const pivotDrag=useRef<number|null>(null);
  const loadedThreatId=useRef<number|null>(null);
  const markupDrag = useRef<number | null>(null);
  const reverseArrowDrag = useRef(false);
  const boxDrag = useRef<null | { start: { x: number; y: number }; additive: boolean }>(null);
  const lastRestoredBackup=useRef('');
  const legendRef=useRef<HTMLOutputElement>(null);
  const [rotationStep,setRotationStep]=useState(15);
  const [showLabels,setShowLabels]=useState(true);
  const [opponentId,setOpponentId]=useState('joe');
  const [showEnemy,setShowEnemy] = useState(false);
  const [threatSettingsVisible,setThreatSettingsVisible] = useState(true);
  const [threatEnabled,setThreatEnabled] = useState(false);
  const [threatSettings,setThreatSettings] = useState<ThreatSettings>(defaultThreat);
  const [markers, setMarkers] = useState<BaseMarker[]>([]);
  const [deepStrikeMarkers, setDeepStrikeMarkers] = useState<BaseMarker[]>([]);
  const [planName, setPlanName] = useState('');
  const [planIntent, setPlanIntent] = useState('');
  const [sightLines, setSightLines] = useState<SightLine[]>([]);
  const [importError, setImportError] = useState('');
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [side, setSide] = useState<Side>('blue');
  const [visibilityEnabled, setVisibilityEnabled] = useState(false);
  const [screenEnabled, setScreenEnabled] = useState(false);
  const [screenSide, setScreenSide] = useState<Side>('blue');
  const [screenRange, setScreenRange] = useState<6 | 8>(8);
  const [measureEnabled, setMeasureEnabled] = useState(false);
  const [movementEnabled, setMovementEnabled] = useState(false);
  const [boundedMoveEnabled, setBoundedMoveEnabled] = useState(false);
  const [arrowEnabled, setArrowEnabled] = useState(false);
  const [arrowTipFirst,setArrowTipFirst] = useState(false);
  const [markupEnabled, setMarkupEnabled] = useState(false);
  const [markupColor, setMarkupColor] = useState('#ffe071');
  const [markupPaths, setMarkupPaths] = useState<MarkupPath[]>([]);
  const [selectedMarkup,setSelectedMarkup] = useState<number|null>(null);
  const selectEnabled=!arrowEnabled&&!markupEnabled&&!pivotEnabled&&!measureEnabled;
  useEffect(()=>{
    const onKey=(event:KeyboardEvent)=>{
      const target=event.target;
      if(event.defaultPrevented||!selectEnabled||selectedMarkup===null||target instanceof HTMLElement&&(target.isContentEditable||['INPUT','TEXTAREA','SELECT'].includes(target.tagName)))return;
      if(event.key==='Escape'){setSelectedMarkup(null);return;}
      if(event.key==='Delete'||event.key==='Backspace'){
        event.preventDefault();setMarkupPaths(paths=>paths.filter(path=>path.id!==selectedMarkup));setSelectedMarkup(null);
      }
    };
    window.addEventListener('keydown',onKey);return ()=>window.removeEventListener('keydown',onKey);
  },[selectEnabled,selectedMarkup]);
  const [auditEnabled, setAuditEnabled] = useState(false);
  const [infiltrateEnabled, setInfiltrateEnabled] = useState(false);
  const [suggestionVisible, setSuggestionVisible] = useState(true);
  const [restoredLayout, setRestoredLayout] = useState('');
  const [lastSavedAt, setLastSavedAt] = useState('');
  const [measurement, setMeasurement] = useState<null | {
    start: { x: number; y: number };
    end: { x: number; y: number };
  }>(null);
  const [liveMove, setLiveMove] = useState<null | {
    start: { x: number; y: number };
    end: { x: number; y: number };
    distance: number;
    maximum: number;
  }>(null);
  const [selectionBox, setSelectionBox] = useState<null | {
    start: { x: number; y: number };
    end: { x: number; y: number };
  }>(null);

  const selectedId = selectedIds.at(-1) ?? null;
  const selectedIdSet = useMemo(() => new Set(selectedIds), [selectedIds]);
  const selected = markers.find(({ id }) => id === selectedId) ?? null;
  const selectedMove=selected?.moveInches??14, selectedScout=selected?.scoutInches??0;
  useEffect(()=>{if(loadedThreatId.current!==null&&loadedThreatId.current===selectedId){loadedThreatId.current=null;return;}loadedThreatId.current=null;if(selectedId!==null)setThreatSettings({...defaultThreat,move:selectedMove,scout:selectedScout,useScout:selectedScout>0,useAdvance:selected?.ruleTags?.includes('advance-charge')??false});},[selectedId,selectedMove,selectedScout,selected?.ruleTags]);
  const markerCoherencyIssues = useMemo(() => coherencyIssues(markers), [markers]);
  const coherencyLines = useMemo(() => coherencyMeasurements(markers), [markers]);
  const unitLabels = useMemo(() => {
    if (!suggestionVisible) return [];
    if (!twin) return placeUnitLabels(markers);
    // Keep a leader's own label on the model, while naming the attached unit on the map.
    const attached: Record<string, string> = {
      'newyear:moe': 'Berzerkers\nMaster of Executions',
      'newyear:eight': 'Eightbound\nSlaughterbound',
      'newyear:ex': 'Exalted Eightbound\nSlaughterbound',
      'newyear:bl': 'Exalted Eightbound\nBattle-lust',
      'newyear:jak': 'Jakhals',
      'newyear:gm': 'Goremongers',
      'cd-j': 'Bloodcrushers\nSkullmaster',
      'cd-g': 'Great Unclean One\nEndless Gift',
      'cd-t': 'Bloodthirster\nA’rgath',
      'cd-r': 'Flesh Hounds · left',
      'cd-h': 'Flesh Hounds · right',
    };
    return placeUnitLabels(markers.map(m => {
      if (m.label === 'Rhino · Master of Executions') return {...m, label: 'Rhino\nMaster of Executions'};
      return m.unitId && attached[m.unitId] ? {...m, label: attached[m.unitId]} : m;
    }));
  }, [markers, suggestionVisible, twin]);
  const accountedByArmyUnit = useMemo(() => {
    const counts = new Map<string, number>();
    for (const marker of [...markers, ...deepStrikeMarkers]) {
      const armyUnitId = rosterUnitId(marker, armyData);
      if (armyUnitId) counts.set(armyUnitId, (counts.get(armyUnitId) ?? 0) + 1);
    }
    return counts;
  }, [armyData, deepStrikeMarkers, markers]);
  const unplacedModels = useMemo(() => armyData.units.reduce((total, unit) => total + Math.max(0, unit.models - (accountedByArmyUnit.get(unit.id) ?? 0)), 0), [accountedByArmyUnit, armyData]);

  function navigateMatchup(first: string, second: string, letter: string) {
    const match = layoutsData.layouts.find((candidate) => candidate.layout === letter && (
      (candidate.attacker.forceDisposition === first && candidate.defender.forceDisposition === second)
      || (candidate.attacker.forceDisposition === second && candidate.defender.forceDisposition === first)
    ));
    if (!match) return;
    const target = armyId==='daemons' && openingFor(match.id) ? openingUrl(match.id,reserveGuo) : `/planner/?layout=${match.id}&army=${armyId}`;
    router.push(target + `&first=${dispositionId(first)}&second=${dispositionId(second)}`);
  }

  useEffect(() => {
    setRestoredLayout('');
    setArrowEnabled(false);setPivotEnabled(false);setImportError('');
    setMeasurement(null);setMeasureEnabled(false);setMarkupEnabled(false);
    setMovementEnabled(false);setBoundedMoveEnabled(false);setScreenEnabled(false);
    setInfiltrateEnabled(false);setAuditEnabled(false);setOpponentId('joe');
    setSelectedMarkup(null);
    setSuggestionVisible(true);
    setLastSavedAt('');
    try {
      setHasEarlier(!!earlierKey && !!(localStorage.getItem(earlierKey) || localStorage.getItem(earlierKey + ':backup')));
      setHasPrior(!!priorKey && !!(localStorage.getItem(priorKey) || localStorage.getItem(priorKey + ':backup')));
      setHasThird(!!thirdKey && !!(localStorage.getItem(thirdKey) || localStorage.getItem(thirdKey + ':backup')));
      setHasFourth(!!fourthKey && !!(localStorage.getItem(fourthKey) || localStorage.getItem(fourthKey + ':backup')));
      const primary = localStorage.getItem(storageKey);
      const backup = localStorage.getItem(`${storageKey}:backup`);
      let data: SavedPlanner | null = null;
      let restoredBackup = false;
      for (const [raw, isBackup] of [[primary, false], [backup, true]] as const) {
        if (!raw) continue;
        try {
          const candidate=JSON.parse(raw) as SavedPlanner;
          if(!Array.isArray(candidate?.markers))continue;
          const scale=(m:PlannerMarker)=>({...m,x:m.x*TABLE_WIDTH,y:m.y*TABLE_HEIGHT});
          validatePlan({...candidate,schemaVersion:1,layoutId:layout.id,name:candidate.planName??'',
            markers:candidate.markers.map(scale),deepStrikeMarkers:candidate.deepStrikeMarkers?.map(scale)});
          const upgrade=(m:PlannerMarker)=>updateWingEstimate(m,layout.id);
          data=armyId==='daemons'?{...candidate,markers:candidate.markers.map(upgrade),deepStrikeMarkers:candidate.deepStrikeMarkers?.map(upgrade)}:candidate;
          restoredBackup = isBackup;
          break;
        } catch {
          // Try the rolling backup before giving up on this layout.
        }
      }
      if (data) {
        if(armyId==='thousand-sons')data=correctThousandSonsRoster(data);
        setMarkers(Array.isArray(data.markers) ? data.markers : []);
        setDeepStrikeMarkers(Array.isArray(data.deepStrikeMarkers) ? data.deepStrikeMarkers : []);
        setOpponentId(currentOpponent([...data.markers,...(data.deepStrikeMarkers??[])]));
        setPlanName(data.planName ?? 'Saved deployment');
        if(data.threatSettings){setThreatSettings(data.threatSettings);loadedThreatId.current=data.selectedIds?.at(-1)??null;}setThreatEnabled(data.threatEnabled??false);
        setPlanIntent(data.planIntent || '');
        setPivotLines(data.pivotLines??[]);setSelectedPivot(null);
        setSightLines(Array.isArray(data.sightLines) ? data.sightLines : []);
        setMarkupPaths(Array.isArray(data.markupPaths) ? data.markupPaths : []);
        nextId.current = Math.max(0, ...[...(data.markers || []), ...(data.deepStrikeMarkers || [])].map(({ id }) => id)) + 1;
        nextMarkupId.current = Math.max(0, ...(data.markupPaths || []).map(({ id }) => id)) + 1;
        if (data.side) setSide(data.side);
        if (typeof data.visibilityEnabled === 'boolean') setVisibilityEnabled(data.visibilityEnabled);
        if (typeof data.screenEnabled === 'boolean') setScreenEnabled(data.screenEnabled);
        if (data.screenSide) setScreenSide(data.screenSide);
        setScreenRange(data.screenRange === 6 ? 6 : 8);
        if (typeof data.measureEnabled === 'boolean') setMeasureEnabled(data.measureEnabled);
        if (typeof data.movementEnabled === 'boolean') setMovementEnabled(data.movementEnabled);
        if (typeof data.boundedMoveEnabled === 'boolean') setBoundedMoveEnabled(data.boundedMoveEnabled);
        if (typeof data.markupEnabled === 'boolean') setMarkupEnabled(data.markupEnabled);
        if (data.markupColor) setMarkupColor(data.markupColor);
        if (typeof data.auditEnabled === 'boolean') setAuditEnabled(data.auditEnabled);
        if (typeof data.infiltrateEnabled === 'boolean') setInfiltrateEnabled(data.infiltrateEnabled);
        if (data.measurement) setMeasurement(data.measurement);
        const restoredMarkers=data.markers;
        setSelectedIds(Array.isArray(data.selectedIds) ? data.selectedIds.filter((id) => restoredMarkers.some((marker) => marker.id === id)) : []);
        lastRestoredBackup.current=restoredBackup?storageKey:'';
        setLastSavedAt(restoredBackup ? 'restored' : data.savedAt || 'restored');
      } else {
        const fromInches=(m:PlannerMarker)=>({...m,x:m.x/TABLE_WIDTH,y:m.y/TABLE_HEIGHT});
        if(twin)setOpponentId('newyear');
        const staged = twin ? {markers:twin.markers.map(fromInches),deepStrikeMarkers:(twin.deepStrikeMarkers??[]).map(fromInches)} : armyId==='daemons' ? deployment(armyData,layout.id,false,reserveGuo) : {markers:[],deepStrikeMarkers:[]};
        setSide('blue');setVisibilityEnabled(false);setThreatEnabled(false);setShowEnemy(false);
        setMarkers(staged.markers);
        setDeepStrikeMarkers(staged.deepStrikeMarkers);
        setPlanName(twin?twin.name:study?opponentName+' · deployment':armyId==='daemons'?'Roster tray':'');
        setPlanIntent(twin?twin.intent??'':armyId==='daemons'&&!study?'Staged models only. Move into a legal deployment.':'');
        setSightLines([]);setPivotLines([]);setSelectedPivot(null);
        setMarkupPaths([]);
        setSelectedIds([]);
        nextId.current = Math.max(0,...staged.markers.map(m=>m.id),...staged.deepStrikeMarkers.map(m=>m.id))+1;
        nextMarkupId.current = 1;
      }
    } catch {
      setImportError('Could not restore this board. Your saved data is unchanged.');
      return;
    }
    setRestoredLayout(storageKey);
  }, [armyData, armyId, storageKey, layout.id, study, reserveGuo, opponentName,twin,earlierKey,priorKey,thirdKey,fourthKey]);

  useEffect(() => {
    if (restoredLayout !== storageKey) return;
    const savedAt = new Date().toISOString();
    const saved: SavedPlanner = {
      markers, deepStrikeMarkers, planName, planIntent, sightLines, markupPaths, pivotLines, threatSettings, threatEnabled, side, visibilityEnabled, screenEnabled,
      screenSide, screenRange, measureEnabled, movementEnabled, boundedMoveEnabled, markupEnabled, markupColor, auditEnabled, infiltrateEnabled,
      measurement, selectedIds, savedAt,rosterRevision:2,
    };
    const serialized = JSON.stringify(saved);
    try {
      const previous = localStorage.getItem(storageKey);
      if (previous && previous !== serialized && lastRestoredBackup.current!==storageKey) {
        localStorage.setItem(`${storageKey}:backup`, previous);
      }
      localStorage.setItem(storageKey, serialized);
      lastRestoredBackup.current='';
      setLastSavedAt(savedAt);
    } catch {setLastSavedAt('');setImportError('Autosave unavailable. Export your plan to keep a copy.');}
  }, [auditEnabled, boundedMoveEnabled, deepStrikeMarkers, infiltrateEnabled, storageKey, markers, markupColor, markupEnabled, markupPaths, measureEnabled, measurement, movementEnabled, planIntent, planName, pivotLines, threatSettings, threatEnabled, restoredLayout, screenEnabled, screenSide, screenRange, selectedIds, side, sightLines, visibilityEnabled]);

  useEffect(()=>{
    if(requestedOpponent){setOpponentId(requestedOpponent);setShowEnemy(true);}
  },[requestedOpponent,storageKey]);

  function pointFromEvent(event: PointerEvent) {
    const bounds = boardRef.current!.getBoundingClientRect();
    return {
      x: clamp((event.clientX - bounds.left) / bounds.width, 0, 1),
      y: clamp((event.clientY - bounds.top) / bounds.height, 0, 1),
    };
  }

  function moveMarker(id: number, point: { x: number; y: number }) {
    const marker = markers.find((candidate) => candidate.id === id);
    const origin = dragOrigin.current;
    if (!marker || !origin || origin.id !== id) return;
    point={x:origin.x+point.x-origin.grab.x,y:origin.y+point.y-origin.grab.y};
    let destination = point;
    const movementValues = origin.markers.map(({ moveInches }) => moveInches).filter((value): value is number => Boolean(value));
    const maximum = movementValues.length === origin.markers.length ? Math.min(...movementValues) : marker.moveInches;
    if (boundedMoveEnabled && maximum) {
      destination = constrainMove(origin, point, maximum);
    }
    let dx = destination.x - origin.x;
    let dy = destination.y - origin.y;
    for (const member of origin.markers) {
      const size=projectedSize(member);
      const radiusX = size.widthMm / MM_PER_INCH / TABLE_WIDTH / 2;
      const radiusY = size.heightMm / MM_PER_INCH / TABLE_HEIGHT / 2;
      dx = clamp(dx, radiusX - member.x, 1 - radiusX - member.x);
      dy = clamp(dy, radiusY - member.y, 1 - radiusY - member.y);
    }
    const origins = new Map(origin.markers.map((member) => [member.id, member]));
    setMarkers((current) => current.map((candidate) => {
      const member = origins.get(candidate.id);
      return member ? { ...candidate, x: member.x + dx, y: member.y + dy } : candidate;
    }));
    if (boundedMoveEnabled && maximum) {
      const start = { x: origin.x * TABLE_WIDTH, y: origin.y * TABLE_HEIGHT };
      const end = { x: (origin.x + dx) * TABLE_WIDTH, y: (origin.y + dy) * TABLE_HEIGHT };
      setLiveMove({ start, end, distance: Math.hypot(end.x - start.x, end.y - start.y), maximum });
    }
  }

  function onBoardPointerMove(event: PointerEvent<HTMLDivElement>) {
    if(pivotDrag.current!==null){const point=pointFromEvent(event);setPivotLines(lines=>lines.map(p=>p.id===pivotDrag.current?{...p,angle:Math.atan2(point.y*60-p.y,point.x*44-p.x)}:p));return;}

    if (dragId.current !== null) {
      moveMarker(dragId.current, pointFromEvent(event));
    } else if (markupDrag.current !== null) {
      const point = pointFromEvent(event);
      const reverse=reverseArrowDrag.current;
      setMarkupPaths((current) => current.map((path) => path.id === markupDrag.current ? {
        ...path,
        points: path.kind==='arrow'&&reverse
          ? [{x:point.x*TABLE_WIDTH,y:point.y*TABLE_HEIGHT},path.points.at(-1)!]
          : [...(path.kind==='arrow'?path.points.slice(0,1):path.points), { x: point.x * TABLE_WIDTH, y: point.y * TABLE_HEIGHT }],
      } : path));
    } else if (measureDrag.current) {
      const point = pointFromEvent(event);
      setMeasurement((current) => current ? {
        ...current,
        end: { x: point.x * TABLE_WIDTH, y: point.y * TABLE_HEIGHT },
      } : current);
    } else if (boxDrag.current) {
      setSelectionBox({ start: boxDrag.current.start, end: pointFromEvent(event) });
    }
  }

  function onBoardPointerDown(event: PointerEvent<HTMLDivElement>) {
    if(selectEnabled)setSelectedMarkup(null);
    if (event.button!==0 || (selectEnabled && event.target!==event.currentTarget)) return;
    if(pivotEnabled){const point=pointFromEvent(event);event.currentTarget.setPointerCapture(event.pointerId);
      const existing=selectedPivot!==null&&pivotLines.find(p=>p.id===selectedPivot);
      if(existing){pivotDrag.current=existing.id;setPivotLines(lines=>lines.map(p=>p.id===existing.id?{...p,angle:Math.atan2(point.y*60-p.y,point.x*44-p.x)}:p));}
      else {const id=Math.max(0,...pivotLines.map(p=>p.id))+1;setPivotLines(lines=>[...lines,{id,x:point.x*44,y:point.y*60,angle:0,color:markupColor}]);setSelectedPivot(id);pivotDrag.current=id;}
      return;
    }
    if (markupEnabled || arrowEnabled) {
      event.currentTarget.setPointerCapture(event.pointerId);
      const point = pointFromEvent(event);
      const path: MarkupPath = {
        id: nextMarkupId.current++,
        ...(arrowEnabled?{kind:'arrow' as const}:{}),
        color: markupColor,
        points: [{ x: point.x * TABLE_WIDTH, y: point.y * TABLE_HEIGHT }],
      };
      reverseArrowDrag.current=arrowEnabled&&arrowTipFirst;
      markupDrag.current = path.id;
      setMarkupPaths((current) => [...current, path]);
      return;
    }
    event.currentTarget.setPointerCapture(event.pointerId);
    const point = pointFromEvent(event);
    if (measureEnabled) {
      measureDrag.current = true;
      const tablePoint = { x: point.x * TABLE_WIDTH, y: point.y * TABLE_HEIGHT };
      setMeasurement({ start: tablePoint, end: tablePoint });
      return;
    }
    boxDrag.current = { start: point, additive: event.metaKey || event.ctrlKey };
    setSelectionBox({ start: point, end: point });
  }

  function finishBoardPointer() {
    if (selectionBox && boxDrag.current) {
      const left = Math.min(selectionBox.start.x, selectionBox.end.x);
      const right = Math.max(selectionBox.start.x, selectionBox.end.x);
      const top = Math.min(selectionBox.start.y, selectionBox.end.y);
      const bottom = Math.max(selectionBox.start.y, selectionBox.end.y);
      const boxed = markers.filter(({ x, y }) => x >= left && x <= right && y >= top && y <= bottom).map(({ id }) => id);
      const additive = boxDrag.current.additive;
      setSelectedIds((current) => additive ? [...new Set([...current, ...boxed])] : boxed);
    }
    dragId.current = null;
    dragOrigin.current = null;
    measureDrag.current = false;
    markupDrag.current = null;
    reverseArrowDrag.current=false;
    pivotDrag.current=null;
    boxDrag.current = null;
    setSelectionBox(null);
    setLiveMove(null);
  }

  function removeSelected() {
    if (selectedIds.length === 0) return;
    const removed = new Set(selectedIds);
    setMarkers((current) => current.filter(({ id }) => !removed.has(id)));
    setSelectedIds([]);
  }

  function markSelectedDeepStrike() {
    const result = moveSelectedUnitsToDeepStrike(markers, deepStrikeMarkers, selectedIds);
    setMarkers(result.markers);
    setDeepStrikeMarkers(result.deepStrikeMarkers);
    setSelectedIds([]);
  }

  function returnModels(models:PlannerMarker[]){
    try {
      const placed=stageGroup(models,markers,true);
      const ids=new Set(placed.map(m=>m.id));
      setMarkers([...markers,...placed]);setDeepStrikeMarkers(deepStrikeMarkers.filter(m=>!ids.has(m.id)));
      setSelectedIds([...ids]);setSuggestionVisible(true);setImportError('');
    } catch(error){setImportError(error instanceof Error?error.message:'Could not return reserved models.');}
  }

  function toggleArmyReserve(unitId:string,enabled:boolean) {
    const result=setArmyReserve(armyData,unitId,markers,deepStrikeMarkers,enabled,nextId.current,side);
    if(!enabled)return returnModels(deepStrikeMarkers.filter(m=>!result.deepStrikeMarkers.includes(m)));
    nextId.current=result.nextId;setMarkers(result.markers);setDeepStrikeMarkers(result.deepStrikeMarkers);setSelectedIds([]);
  }

  function toggleEnemyReserve(listId:string,unit:OpponentUnit,enabled:boolean){
    const rosterId=`${listId}:${unit.id}`;
    if(!enabled)return returnModels(deepStrikeMarkers.filter(m=>m.rosterUnitId===rosterId));
    try{const result=spawnOpponents(listId,[unit],markers,deepStrikeMarkers,nextId.current,side==='blue'?'red':'blue');nextId.current=result.nextId;
    setDeepStrikeMarkers(ms=>[...ms,...markers.filter(m=>m.rosterUnitId===rosterId),...result.added]);setMarkers(ms=>ms.filter(m=>m.rosterUnitId!==rosterId));setSelectedIds([]);
    }catch(error){setImportError(error instanceof Error?error.message:'Could not reserve opponent unit.');}
  }

  function addArmyUnit(unit: (typeof armyData.units)[number]) {
    const groupId = unit.attachedTo ?? unit.id;
    const remaining = unit.models - (accountedByArmyUnit.get(unit.id) ?? 0);
    const additions = Array.from({ length: remaining }, (): BaseMarker => ({
      id: nextId.current++, x:0, y:0,
      widthMm: unit.baseMm,
      heightMm: unit.heightMm??unit.baseMm,
      wings: unit.wings,
      ruleTags: unit.ruleTags,
      label: unit.name,
      side,
      unitId: groupId,
      rosterUnitId: unit.id,
      moveInches: unit.movementInches,
    }));
    try{
      const added=stageGroup(additions,markers);
      setMarkers([...markers,...added]);setSelectedIds(added.map(({id})=>id));
      setSuggestionVisible(true);setImportError('');
    }catch(error){setImportError(error instanceof Error?error.message:'Could not stage unit.');}
  }

  function placeDaemons(turnOne:boolean) {
    const staged = deployment(armyData,layout.id,turnOne,reserveGuo);
    const place = (m:PlannerMarker) => {
      const previous=[...markers,...deepStrikeMarkers].find(old=>old.rosterUnitId===m.rosterUnitId);
      return {...m,id:nextId.current++,wings:refitWings(m,previous)};
    };
    setMarkers([...markers.filter(m=>!rosterUnitId(m,armyData)),...staged.markers.map(place)]);
    setDeepStrikeMarkers([...deepStrikeMarkers.filter(m=>!rosterUnitId(m,armyData)),...staged.deepStrikeMarkers.map(place)]);
    setPlanName(study?opponentName+(turnOne?' · turn 1':' · deployment'):'Roster tray');
    setSide('blue');setSelectedIds([]);setSuggestionVisible(true);setSightLines([]);setPlanIntent('');
  }

  function loadArmy() {
    setMarkers(ms=>ms.filter(m=>!rosterUnitId(m,armyData)));setDeepStrikeMarkers(ms=>ms.filter(m=>!rosterUnitId(m,armyData)));
    setSelectedIds([]);setSuggestionVisible(true);
  }

  function pickUnit(rosterId:string) {
    const member=markers.find(m=>m.rosterUnitId===rosterId || rosterUnitId(m,armyData)===rosterId);
    if(!member)return;
    const group=markers.filter(m=>m.side===member.side&&(member.unitId?m.unitId===member.unitId:m.id===member.id));
    setSelectedIds(group.map(m=>m.id));setSuggestionVisible(true);
    setMeasureEnabled(false);setArrowEnabled(false);setMarkupEnabled(false);setPivotEnabled(false);
    setSelectedMarkup(null);
  }

  function clearOpponent(id:string){
    const keep=(m:PlannerMarker)=>!m.rosterUnitId?.startsWith(id+':');
    setMarkers(markers.filter(keep));setDeepStrikeMarkers(deepStrikeMarkers.filter(keep));
    setSelectedIds([]);setSightLines([]);setImportError('');
  }

  function addEnemy(listId:string,units:OpponentUnit[]) {
    try {const result=spawnOpponents(listId,units,markers,deepStrikeMarkers,nextId.current,side==='blue'?'red':'blue');
    nextId.current=result.nextId;setMarkers(current=>[...current,...result.added]);setSelectedIds(result.added.slice(-1).map(m=>m.id));setSuggestionVisible(true);setImportError('');
    }catch(error){setImportError(error instanceof Error?error.message:'Could not stage opponent.');}
  }

  function rotateSelected(degrees:number) {
    const next=rotateSelection(markers,selectedIdSet,degrees);
    if(!next){
      setImportError('This selection is too wide for that rotation. Try a smaller step or fewer models.');
      return;
    }
    setImportError('');
    setMarkers(next);
  }

  const loadPlan = useCallback((data: PlannerImport & Partial<PlanFile>) => {
    data=validatePlan(data);
    if (data.schemaVersion !== 1 || !Array.isArray(data.markers)) throw new Error('Unsupported deployment-plan file.');
    if (data.layoutId !== layout.id) throw new Error(`This plan is for ${data.layoutId}, not ${layout.id}.`);
    const imported = data.markers.map((marker) => ({
      ...marker,
      x: marker.x / TABLE_WIDTH,
      y: marker.y / TABLE_HEIGHT,
    }));
    const importedDeepStrike = (data.deepStrikeMarkers || []).map((marker) => ({
      ...marker,
      x: marker.x / TABLE_WIDTH,
      y: marker.y / TABLE_HEIGHT,
    }));
    setMarkers(imported);
    setOpponentId(currentOpponent([...imported,...importedDeepStrike]));
    setMeasurement(null);setMeasureEnabled(false);setMarkupEnabled(false);setArrowEnabled(false);setPivotEnabled(false);
    setDeepStrikeMarkers(importedDeepStrike);
    nextId.current = Math.max(0, ...imported.map(({ id }) => id), ...importedDeepStrike.map(({ id }) => id)) + 1;
    setPivotLines(data.pivotLines??[]);setSelectedPivot(null);
    setSightLines(data.sightLines || []);
    setSelectedMarkup(null);
    setMarkupPaths(data.markupPaths || []);
    nextMarkupId.current=Math.max(0,...(data.markupPaths||[]).map(p=>p.id))+1;
    if(data.side)setSide(data.side);
    if(data.threatSettings)setThreatSettings(data.threatSettings);
    setPlanName(data.name || 'Imported plan');
    setPlanIntent(data.intent || '');
    const threatId=imported.find(m=>m.id===data.threatModelId)?.id;loadedThreatId.current=threatId??null;setSelectedIds(threatId!==undefined?[threatId]:[]);setThreatEnabled(data.threatEnabled??false);
    setSuggestionVisible(true);
    setImportError('');
  }, [layout.id]);

  const pendingExample=useRef<AbortController|null>(null);
  useEffect(()=>()=>pendingExample.current?.abort(),[storageKey]);
  const loadExample = useCallback(async () => {
    try {
      if (!bundledPlan) throw new Error('No bundled Necron plan exists for this layout.');
      pendingExample.current?.abort();
      const request=new AbortController();
      pendingExample.current=request;
      const response = await fetch(`${referenceRoot}/plans/${bundledPlan.file}`,{signal:request.signal});
      if (!response.ok) throw new Error('Could not load the bundled deployment.');
      const plan=await response.json();
      if(!request.signal.aborted)loadPlan(plan);
    } catch (error) {
      if(error instanceof Error&&error.name==='AbortError')return;
      setImportError(error instanceof Error ? error.message : 'Could not load example plan.');
    }
  }, [bundledPlan, loadPlan]);

  useEffect(() => {
    if(!bundledPlan || searchParams.get('plan'))return;
    let hasSavedDeployment=false;
    try{hasSavedDeployment=localStorage.getItem(storageKey)!==null;}catch{return;}
    if ((searchParams.get('suggestion') === '1' || !hasSavedDeployment) && bundledPlan) {
      void loadExample();
    }
  }, [bundledPlan, storageKey, loadExample, searchParams]);

  const openSavedPlan = useCallback((data:PlanFile,id:string)=>{
    if(!layoutsData.layouts.some(l=>l.id===data.layoutId))throw new Error('Unknown layout in saved plan.');
    const targetArmy=data.armyId??'necrons';
    if(data.layoutId!==layout.id||targetArmy!==armyId){router.push(`/planner/?layout=${encodeURIComponent(data.layoutId)}&army=${targetArmy}&plan=${encodeURIComponent(id)}`);return;}
    loadPlan(data);
  },[armyId,layout.id,loadPlan,router]);
  function currentPlan():PlanFile{return {schemaVersion:1,armyId,rosterRevision:2,name:planName||armyData.name,layoutId:layout.id,intent:planIntent,markers:markers.map(m=>({...m,x:m.x*TABLE_WIDTH,y:m.y*TABLE_HEIGHT})),deepStrikeMarkers:deepStrikeMarkers.map(m=>({...m,x:m.x*TABLE_WIDTH,y:m.y*TABLE_HEIGHT})),sightLines,markupPaths,pivotLines,side,threatSettings,threatEnabled,threatModelId:selectedId??undefined};}

  return (
    <main className="planner-shell">
      <div className="planner-workspace">
        <nav className="planner-controls" aria-label="Deployment planner controls">
          <div className="planner-context-row">
            <Link className="planner-back-link" href="/library/">← All tools</Link>
            {twin&&<a className="planner-back-link" href={basePath+'/world-eaters-study/twin.html#'+twinKey}>Twin Rhinos guide ↗</a>}
            {study&&!twin&&<Link className="planner-back-link" href={'/matchups/daemons-'+study+'/?layout='+layout.layout+(vsVotann&&!reserveGuo?'&opening=table':'')}>{vsVotann?'Yaegir':'Custodes'} guide ↗</Link>}
            <Link className="planner-back-link" href="/missions/">Missions</Link>
            <label className="planner-army-select">Army<select aria-label="Army" value={armyId} onChange={event=>router.push(`/planner/?layout=${layout.id}&army=${event.target.value}`)}><option value="daemons">Daemonic Incursion · 2,000</option><option value="thousand-sons">Somehow...Magnus returned</option><option value="necrons">Brighton Necrons</option></select></label>
            <label className="matchup-selector">
              <span>First objective</span>
              <select aria-label="First objective" value={firstDisposition} onChange={(event) => navigateMatchup(event.target.value, secondDisposition, layout.layout)}>
                {dispositions.map((name) => <option key={name} value={name}>{name}</option>)}
              </select>
            </label>
            <span className="matchup-versus">vs</span>
            <label className="matchup-selector">
              <span>Second objective</span>
              <select aria-label="Second objective" value={secondDisposition} onChange={(event) => navigateMatchup(firstDisposition, event.target.value, layout.layout)}>
                {dispositions.map((name) => <option key={name} value={name}>{name}</option>)}
              </select>
            </label>
            <label className="layout-selector">
              <span>Layout</span>
              <select aria-label="Layout" value={layout.layout} onChange={(event) => navigateMatchup(firstDisposition, secondDisposition, event.target.value)}>
                {['A', 'B', 'C'].map((letter) => <option key={letter} value={letter}>{letter}</option>)}
              </select>
            </label>
            {planName && <span className="toolbar-note" title={planIntent || 'Saved automatically in this browser.'}>{planName}</span>}
            {lastSavedAt && <span className="local-save-status">Saved {lastSavedAt === 'restored' ? 'backup' : new Date(lastSavedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>}
            {importError && <span className="planner-import-error">{importError}</span>}
            {unplacedModels > 0 && <span className="army-warning">⚠ {unplacedModels} army model{unplacedModels === 1 ? '' : 's'} not placed</span>}
            {deepStrikeMarkers.length > 0 && <span className="deep-strike-status">{deepStrikeMarkers.length} in deep strike</span>}
            <span className={`planner-status${markerCoherencyIssues.size ? ' warning' : ''}`}>
              {markers.length} models · {markerCoherencyIssues.size ? `${markerCoherencyIssues.size} incoherent` : 'coherent'}
            </span>
            <a className="planner-source-link" href={study?"https://assets.warhammer-community.com/eng_09-12_warhammer40k_event_companion-nhuujbdwr1-bkjc4crzf4.pdf#page="+page:`${referenceRoot}/current-layout-reference.pdf#page=${layout.pdfPage - 7}`} target="_blank">Current PDF ↗</a>
          </div>

          <div className="planner-toolstrip" aria-label="Planner tools">
            {bundledPlan && <button onClick={loadExample} title="Replace the board with the bundled suggested deployment">Load suggestion</button>}
            {bundledPlan && planName && <button className={suggestionVisible ? 'suggestion-toggle active' : 'suggestion-toggle'} aria-pressed={suggestionVisible} onClick={() => { setSuggestionVisible((visible) => !visible); setSelectedIds([]); }} title="Show or hide the suggested deployment without deleting it">{suggestionVisible ? 'Hide suggestion' : 'Show suggestion'}</button>}
            <Link className="toolbar-link" href="/plans/" title="View every saved deployment plan">All plans</Link>
            <span className="toolstrip-divider" />
            <span className="selection-chip" title={selected ? `${selected.moveInches ? `M ${selected.moveInches}″ · ` : ''}drag any selected model to move the group` : 'Click a model, unit label, or drag a box; Ctrl/Cmd-click toggles models'}>
              {selectedIds.length > 1 ? `${selectedIds.length} selected` : selected ? selected.label : 'No selection'}
            </span>
            <button disabled={selectedIds.length<2||new Set(markers.filter(m=>selectedIdSet.has(m.id)).map(m=>m.side)).size!==1} onClick={()=>{const group=markers.filter(m=>selectedIdSet.has(m.id));const tags=[...new Set(group.flatMap(m=>m.ruleTags??[]))];const scout=Math.min(...group.map(m=>m.scoutInches??0));setMarkers(ms=>ms.map(m=>selectedIdSet.has(m.id)?{...m,unitId:`group-${selectedIds[0]}`,ruleTags:tags,scoutInches:scout}:m));}} title="Select all models in the bodyguard and leader first. Groups share coherency and reserve selection.">Group selected</button>
            <RotationArrows target="selection" disabled={!selected} step={rotationStep} onRotate={rotateSelected}>
              <select aria-label="Rotation step" title="Degrees per click" value={rotationStep} onChange={event=>setRotationStep(Number(event.target.value))}>
                {[1,5,15,30,45,90].map(step=><option key={step} value={step}>{step}°</option>)}
              </select>
            </RotationArrows>
            <button className="danger-button" disabled={selectedIds.length === 0} onClick={removeSelected} title="Remove selected models">Remove</button>
            <button className="deep-strike-toggle" disabled={selectedIds.length === 0} onClick={markSelectedDeepStrike} title="Move every model in the selected unit or units into deep strike">Deep strike</button>
            <button disabled={markers.length === 0} onClick={() => { setMarkers([]); setSelectedIds([]); setSightLines([]); setPlanName(''); setPlanIntent(''); }} title="Remove models on the board and keep your reserves">Clear board</button>
            <span className="toolstrip-divider" />
            <button aria-pressed={showLabels} title="Toggle unit labels. Select units from the roster when hidden." onClick={()=>setShowLabels(v=>!v)}>{showLabels?'Hide labels':'Show labels'}</button>
            <button disabled={!selected} aria-pressed={threatEnabled} onClick={()=>{setThreatEnabled(v=>!v);setThreatSettingsVisible(true);}}>Threat ranges</button>
            {threatEnabled&&selected&&<button onClick={()=>setThreatSettingsVisible(v=>!v)}>{threatSettingsVisible?'Hide threat settings':'Show threat settings'}</button>}
            <button className={auditEnabled ? 'audit-toggle active' : 'audit-toggle'} onClick={() => setAuditEnabled((enabled) => !enabled)} title="Show the deployment zones and sight-blocking geometry the planner reads">Map check</button>
            <button className={infiltrateEnabled ? 'infiltrate-toggle active' : 'infiltrate-toggle'} onClick={() => setInfiltrateEnabled((enabled) => !enabled)} title={`Show every position within 8″ of the opponent's ${side === 'blue' ? 'red' : 'blue'} deployment zone`}>Infiltrate 8″</button>
            <button className={visibilityEnabled ? 'los-toggle active' : 'los-toggle'} disabled={!selected} onClick={() => setVisibilityEnabled((enabled) => !enabled)} aria-pressed={visibilityEnabled} title="Trace angles from the base perimeter and any wings">Visibility</button>
            <button className={movementEnabled ? 'movement-toggle active' : 'movement-toggle'} disabled={!selected?.moveInches} onClick={() => setMovementEnabled((enabled) => !enabled)} title="Show the selected model's real Movement range">Move range{movementEnabled && selected?.moveInches ? ` ${selected.moveInches}″` : ''}</button>
            <button className={boundedMoveEnabled ? 'bounded-move-toggle active' : 'bounded-move-toggle'} onClick={() => setBoundedMoveEnabled((enabled) => !enabled)} title="Limit dragging to the model's Movement characteristic and measure it live">Move lock</button>
            <span className="screen-side-toggle" aria-label="Deep-strike screening side">
              <button className={screenSide === 'blue' ? 'active blue' : ''} onClick={() => setScreenSide('blue')} title="Use blue models for screening">B</button>
              <button className={screenSide === 'red' ? 'active red' : ''} onClick={() => setScreenSide('red')} title="Use red models for screening">R</button>
            </span>
            {([6, 8] as const).map(range => <button key={range} className={screenEnabled && screenRange === range ? 'screen-toggle active' : 'screen-toggle'} aria-pressed={screenEnabled && screenRange === range} onClick={() => { setScreenRange(range); setScreenEnabled(!screenEnabled || screenRange !== range); }} title={`Show the ${range}″ Deep Strike exclusion zone around ${screenSide} models, measured from their base edges`}>Deep strike {range}″</button>)}
            <button className={measureEnabled ? 'measure-toggle active' : 'measure-toggle'} onClick={() => {setArrowEnabled(false);setMeasureEnabled((enabled) => !enabled);setPivotEnabled(false);setMarkupEnabled(false);}} title="Drag between any two points to measure distance; double-click the board to clear the ruler">Ruler</button>
            <input className="toolbar-colour" aria-label="Markup colour" title="Markup colour" type="color" value={markupColor} onChange={(event) => setMarkupColor(event.target.value)} />
            <button aria-pressed={pivotEnabled} onClick={()=>{setArrowEnabled(false);setPivotEnabled(v=>!v);setMarkupEnabled(false);setMeasureEnabled(false);}}>Pivot sight line</button>
            {pivotEnabled&&<><button onClick={()=>setSelectedPivot(null)}>New pivot</button><select aria-label="Selected pivot" value={selectedPivot??''} onChange={e=>setSelectedPivot(e.target.value?Number(e.target.value):null)}><option value="">Place new pivot</option>{pivotLines.map(p=><option key={p.id} value={p.id}>Pivot {p.id}</option>)}</select><button disabled={selectedPivot===null} onClick={()=>{setPivotLines(lines=>lines.filter(p=>p.id!==selectedPivot));setSelectedPivot(null);}}>Delete pivot</button></>}
            <button aria-label="Select" aria-pressed={selectEnabled} onClick={()=>{setArrowEnabled(false);setMarkupEnabled(false);setPivotEnabled(false);setMeasureEnabled(false);}} title="Select an arrow or drawing, then press Delete or Backspace"><svg className="select-hand-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 13V4a2 2 0 0 1 4 0v6-2a2 2 0 0 1 4 0v3-1a2 2 0 0 1 4 0v6c0 4-2 6-6 6h-1c-2 0-3-1-4-2l-5-6a2 2 0 0 1 3-3l1 2Z"/></svg>Select</button>
            <button className={markupEnabled ? 'markup-toggle active' : 'markup-toggle'} onClick={() => {setArrowEnabled(false);setMarkupEnabled((enabled) => !enabled);setPivotEnabled(false);}} title="Draw routes, zones, and notes on the map">Draw</button>
            <button aria-pressed={arrowEnabled} onClick={()=>{setArrowEnabled(v=>!v);setMarkupEnabled(false);setPivotEnabled(false);setMeasureEnabled(false);}} title="Drag to draw an arrow with its straight-line length in inches; choose its colour beside Ruler">Arrow</button>
            {arrowEnabled&&<label className="arrow-direction" title="Place the arrowhead first, then drag back to the tail"><input type="checkbox" aria-label="Draw arrows tip first" checked={arrowTipFirst} onChange={e=>setArrowTipFirst(e.target.checked)}/>Tip first</label>}
            <button disabled={markupPaths.length === 0} onClick={() => setMarkupPaths((current) => current.slice(0, -1))} title="Undo the last markup stroke">Undo ink</button>
            <button className="danger-button" disabled={markupPaths.length === 0} onClick={() => setMarkupPaths([])} title="Clear all markup">Clear ink</button>
            {selected && markerCoherencyIssues.has(selected.id) && <span className="coherency-chip" title={markerCoherencyIssues.get(selected.id)?.join('; ')}>Out of coherency</span>}
            {sightLines.length > 0 && <span className="sight-line-chip" title={sightLines.map((line) => `${line.clear ? 'Visible' : 'Blocked'}: ${line.label}`).join('\n')}>
              {sightLines.filter((line) => line.clear).length} visible · {sightLines.filter((line) => !line.clear).length} blocked
            </span>}
          </div>

          <details className="save-drawer"><summary>Save, load or export a plan</summary>
          <PlanManager key={storageKey} getPlan={currentPlan} onOpen={openSavedPlan} requestedId={searchParams.get('plan')} ready={restoredLayout===storageKey} layoutId={layout.id} armyId={armyId}/>
          </details>
          {pivotEnabled&&<p className="pivot-help">Click and drag to place a pivot and rotate its line in both directions. With a pivot selected, drag anywhere on the map to rotate it again. Choose New pivot to add another. Manual visual guide; terrain blocking is not calculated.</p>}

        </nav>

        <div className="planner-main-row">
          <aside className="army-sidebar">
            {screenEnabled && suggestionVisible && <div className="screen-key">
              <span className={screenSide}>{screenSide==='blue'?'Blue':'Red'} · {screenRange}″</span>
              {markers.some(m=>m.side===screenSide&&selectedIdSet.has(m.id))
                ? <strong>Selected unit coverage</strong>
                : <span>Select a {screenSide} model to outline its unit</span>}
            </div>}
            {selected && visibilityEnabled && suggestionVisible && <output className="wing-legend" aria-live="polite" ref={legendRef}/>}
            {selected?.wings&&<WingControls marker={selected} onChange={wings=>setMarkers(ms=>ms.map(m=>m.id===selected.id?{...m,wings}:m))}/>}
            {threatEnabled&&selected&&<ThreatPercentile value={threatSettings} onChange={setThreatSettings} ruleTags={selected.ruleTags}/>}
            {twinMap&&<div className="opening-choice">
              <strong>World Eaters · Twin Rhinos</strong>
              <select aria-label="Twin Rhinos position" value={twinKey ?? ''} style={{width:'100%',minWidth:0}} onChange={event=>router.push('/planner/?army=daemons&layout='+layout.id+'&twin='+event.target.value)}>
                <option value="" disabled>Choose a position</option>
                {Object.entries(twinBoards).map(([id,board])=><option key={id} value={id}>{board.name.split(' · ').slice(1).join(' · ')}</option>)}
              </select>
              <a href={basePath+'/world-eaters-study/twin.html#'+(twinKey ?? 'deploy')}>Step-by-step guide ↗</a>
              {twin&&<>
                <small>{previousTwin ? 'Earlier saved board. Changes here stay separate from the revised board.' : twin.intent+' Each position saves separately.'}</small>
                {previousTwin ? <Link href={'/planner/?army=daemons&layout='+layout.id+'&twin='+twinKey}>Return to revised position</Link> :
                  <><button onClick={()=>loadPlan(twin)}>Reset this position</button>
                    {stagedOpening&&hasFourth&&<Link href={'/planner/?army=daemons&layout='+layout.id+'&twin='+twinKey+'&previous=4'}>Open revision 4</Link>}
                    {hasThird&&<Link href={'/planner/?army=daemons&layout='+layout.id+'&twin='+twinKey+'&previous=3'}>Open revision 3</Link>}
                    {hasPrior&&<Link href={'/planner/?army=daemons&layout='+layout.id+'&twin='+twinKey+'&previous=2'}>Open revision 2</Link>}
                    {hasEarlier&&<Link href={'/planner/?army=daemons&layout='+layout.id+'&twin='+twinKey+'&previous=1'}>Open earlier saved board</Link>}</>}
              </>}
            </div>}
            {vsVotann&&<div className="opening-choice">
              <strong>{reserveGuo?'Heavy fire · GUO in reserve':'Lighter fire · GUO deployed'}</strong>
              <Link href={openingUrl(layout.id,!reserveGuo)}>{reserveGuo?'Lighter fire':'Heavy fire'} ↗</Link>
              <small>Each opening saves separately. Deploy or T1 resets the friendly army.</small>
            </div>}
            <div className="deploy-buttons">
              <button onClick={loadArmy}>Reset army off board</button>
              {armyId==='daemons'&&!twin&&<button onClick={()=>placeDaemons(false)} title="Replace friendly positions with the opening setup">{study?'Deploy':'Stage army'}</button>}
              {study&&!twin&&<button onClick={()=>placeDaemons(true)} title="Replace friendly positions with suggested turn one">T1</button>}
            </div>
            <div className="side-toggle" aria-label="Base side">
              <button className={side === 'blue' ? 'active blue' : ''} onClick={() => setSide('blue')}>Blue</button>
              <button className={side === 'red' ? 'active red' : ''} onClick={() => setSide('red')}>Red</button>
            </div>
            <div className="side-toggle" aria-label="Model catalogue"><button aria-pressed={!showEnemy} onClick={()=>setShowEnemy(false)}>Your army</button><button aria-pressed={showEnemy} onClick={()=>setShowEnemy(true)}>Enemy models</button></div>
            {showEnemy?<EnemyModels onSelect={pickUnit} listId={opponentId} setListId={setOpponentId} onClear={clearOpponent} onAdd={addEnemy} onReserve={toggleEnemyReserve} reserves={deepStrikeMarkers} markers={[...markers,...deepStrikeMarkers]}/>:<div className="army-roster" style={{gridTemplateRows:`repeat(${armyData.units.length}, minmax(0, 1fr))`}}>
              {armyData.units.map((unit) => (
                <div className="army-roster-unit" key={unit.id} data-roster-unit={unit.id}>
                  <div><button className="pick-unit" disabled={!markers.some(m=>rosterUnitId(m,armyData)===unit.id)} onClick={()=>pickUnit(unit.id)} aria-label={'Select '+unit.name}><strong title={unit.name}>{unit.name}</strong></button><span>{accountedByArmyUnit.get(unit.id) ?? 0}/{unit.models} · {unit.points} pts · {unit.baseMm}{unit.heightMm?"×"+unit.heightMm:""}mm · M{unit.movementInches}″ {unit.source&&<a href={unit.source} target="_blank" rel="noreferrer" title="Base and movement source">↗</a>}</span></div>
                  <label className="roster-reserve" title="Check to reserve this unit. Uncheck to return it to the board."><input type="checkbox" aria-label={`Deep strike ${unit.name}`} checked={deepStrikeMarkers.filter(m=>rosterUnitId(m,armyData)===unit.id).length>=unit.models} onChange={e=>toggleArmyReserve(unit.id,e.target.checked)}/> DS</label>
                  <button aria-label={`Add ${unit.name}`} disabled={(accountedByArmyUnit.get(unit.id) ?? 0) >= unit.models} onClick={() => addArmyUnit(unit)}>Add</button>
                </div>
              ))}
            </div>
            }

          </aside>

          <section className="battlefield-panel">
          <div
            ref={boardRef}
            className={`battlefield${visibilityEnabled ? ' visibility-active' : ''}${measureEnabled ? ' measure-active' : ''}${markupEnabled || arrowEnabled ? ' markup-active' : ''}`}
            onPointerDown={onBoardPointerDown}
            onPointerMove={onBoardPointerMove}
            onPointerUp={finishBoardPointer}
            onPointerCancel={finishBoardPointer}
            onDoubleClick={() => { measureDrag.current = false; setMeasurement(null); }}
          >
            <img src={mapUrl} alt={`Map-only view of layout ${layout.layout}`} draggable={false} />
            <svg className="pivot-overlay" viewBox="0 0 44 60" aria-label="Pivot sight lines">{pivotLines.map(p=>{const [a,b]=pivotEndpoints(p);return <g key={p.id} data-pivot={p.id}><line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={p.color} strokeWidth=".14"/><circle cx={p.x} cy={p.y} r=".4" fill={p.color} stroke={selectedPivot===p.id?'white':'#111'} strokeWidth=".12"/><title>Pivot {p.id} · {(p.angle*180/Math.PI).toFixed(1)}°</title></g>})}</svg>
            {threatEnabled&&selected&&<ThreatOverlay marker={selected} settings={applyThreatRules(threatSettings,selected.ruleTags??[])} onAngleChange={directionAngle=>setThreatSettings(s=>({...s,directionAngle}))}/>}
            {auditEnabled && (
              <MapAuditOverlay
                mapUrl={mapUrl}
                terrainMaskUrl={maskUrl}
              />
            )}
            {infiltrateEnabled && <InfiltrateOverlay mapUrl={mapUrl} playerSide={side} />}
            {selected && movementEnabled && selected.moveInches && (
              <svg className="movement-overlay" viewBox={`0 0 ${TABLE_WIDTH} ${TABLE_HEIGHT}`} aria-label={`${selected.label} movement range`}>
                <ellipse
                  cx={selected.x * TABLE_WIDTH}
                  cy={selected.y * TABLE_HEIGHT}
                  transform={`rotate(${selected.angle??0} ${selected.x*TABLE_WIDTH} ${selected.y*TABLE_HEIGHT})`}
                  rx={selected.moveInches + selected.widthMm / MM_PER_INCH / 2}
                  ry={selected.moveInches + selected.heightMm / MM_PER_INCH / 2}
                />
                <text x={selected.x * TABLE_WIDTH} y={selected.y * TABLE_HEIGHT - selected.moveInches - projectedSize(selected).heightMm / MM_PER_INCH / 2 - .5}>
                  M {selected.moveInches}″
                </text>
              </svg>
            )}
            {suggestionVisible && sightLines.length > 0 && (
              <svg className="sight-line-overlay" viewBox={`0 0 ${TABLE_WIDTH} ${TABLE_HEIGHT}`} aria-label="Checked sight lines">
                {sightLines.map((line, index) => (
                  <g key={`${line.label}-${index}`} className={line.clear ? 'clear' : 'blocked'}>
                    <line x1={line.from[0]} y1={line.from[1]} x2={line.to[0]} y2={line.to[1]} />
                    <circle cx={line.from[0]} cy={line.from[1]} r=".38" />
                    {line.blockedAt && <><line className="block-mark" x1={line.blockedAt[0] - .45} y1={line.blockedAt[1] - .45} x2={line.blockedAt[0] + .45} y2={line.blockedAt[1] + .45} /><line className="block-mark" x1={line.blockedAt[0] + .45} y1={line.blockedAt[1] - .45} x2={line.blockedAt[0] - .45} y2={line.blockedAt[1] + .45} /></>}
                    <title>{line.clear ? 'VISIBLE' : 'BLOCKED'} — {line.label}</title>
                  </g>
                ))}
              </svg>
            )}
            {suggestionVisible && screenEnabled &&
              <DeepStrikeOverlay markers={markers} side={screenSide} range={screenRange} selectedIds={selectedIdSet}/>}
            {suggestionVisible && <WingOutlines markers={markers}/>}
            {selected && visibilityEnabled && suggestionVisible &&
              <TerrainVisibility note={legendRef} maskUrl={maskUrl} selected={selected} markers={markers}/>}
            {markupPaths.length > 0 && (
              <svg className={`markup-overlay${selectEnabled?' select-mode':''}`} viewBox={`0 0 ${TABLE_WIDTH} ${TABLE_HEIGHT}`} aria-label="Deployment markup">
                {markupPaths.map(path=><g key={path.id} data-markup-id={path.id} className={selectEnabled&&selectedMarkup===path.id?'selected-markup':''}
                  role="button" tabIndex={selectEnabled?0:-1} aria-label={`Select ${path.kind==='arrow'?'arrow':'drawing'} ${path.id}`} aria-pressed={selectEnabled&&selectedMarkup===path.id}
                  onPointerDown={event=>{if(selectEnabled){event.stopPropagation();event.currentTarget.focus();setSelectedMarkup(path.id);}}}
                  onKeyDown={event=>{if(selectEnabled&&(event.key==='Enter'||event.key===' ')){event.preventDefault();setSelectedMarkup(path.id);}}}>
                  {path.kind==='arrow'?<MeasuredArrow points={path.points} color={path.color}/>:<polyline className="freehand-stroke" points={path.points.map(({x,y})=>`${x},${y}`).join(' ')} stroke={path.color}/>}
                  {selectEnabled&&<polyline className="markup-hit" points={path.points.map(({x,y})=>`${x},${y}`).join(' ')} />}
                </g>)}
              </svg>
            )}
            {suggestionVisible && coherencyLines.length > 0 && (
              <svg className="coherency-overlay" viewBox={`0 0 ${TABLE_WIDTH} ${TABLE_HEIGHT}`} aria-label="Failed coherency measurements">
                {coherencyLines.map((line) => {
                  const x1 = line.from.x * TABLE_WIDTH;
                  const y1 = line.from.y * TABLE_HEIGHT;
                  const x2 = line.to.x * TABLE_WIDTH;
                  const y2 = line.to.y * TABLE_HEIGHT;
                  return <g key={line.key} className={`limit-${line.limit}`}>
                    <line x1={x1} y1={y1} x2={x2} y2={y2} />
                    <text x={(x1 + x2) / 2} y={(y1 + y2) / 2 - .4}>{line.distance.toFixed(1)}″ &gt; {line.limit}″</text>
                  </g>;
                })}
              </svg>
            )}
            {selectionBox && (
              <div
                className="selection-box"
                style={{
                  left: `${Math.min(selectionBox.start.x, selectionBox.end.x) * 100}%`,
                  top: `${Math.min(selectionBox.start.y, selectionBox.end.y) * 100}%`,
                  width: `${Math.abs(selectionBox.end.x - selectionBox.start.x) * 100}%`,
                  height: `${Math.abs(selectionBox.end.y - selectionBox.start.y) * 100}%`,
                }}
              />
            )}
            {suggestionVisible && markers.map((marker) => (
              <button
                type="button"
                key={marker.id}
                className={`base-marker ${marker.side}${selectedIdSet.has(marker.id) ? ' selected' : ''}${markerCoherencyIssues.has(marker.id) ? ' incoherent' : ''}`}
                style={{
                  transform: `translate(-50%, -50%) rotate(${marker.angle??0}deg)`,
                  borderRadius: marker.shape==='hull'?'3px':undefined,
                  left: `${marker.x * 100}%`,
                  top: `${marker.y * 100}%`,
                  width: `${(marker.widthMm / MM_PER_INCH / TABLE_WIDTH) * 100}%`,
                  height: `${(marker.heightMm / MM_PER_INCH / TABLE_HEIGHT) * 100}%`,
                }}
                title={`${marker.label}, ${dimensions(marker.widthMm, marker.heightMm)}, ${marker.side}`}
                aria-label={`${marker.label}, ${dimensions(marker.widthMm, marker.heightMm)}, ${marker.side}`}
                onPointerDown={(event) => {
                  setSelectedMarkup(null);
                  if(!selectEnabled||event.button!==0)return;
                  event.stopPropagation();
                  event.currentTarget.setPointerCapture(event.pointerId);
                  const additive = event.metaKey || event.ctrlKey;
                  let nextSelection: number[];
                  if (additive && selectedIdSet.has(marker.id)) {
                    nextSelection = selectedIds.filter((id) => id !== marker.id);
                  } else if (additive) {
                    nextSelection = [...selectedIds, marker.id];
                  } else if (selectedIdSet.has(marker.id)) {
                    nextSelection = [...selectedIds.filter((id) => id !== marker.id), marker.id];
                  } else {
                    nextSelection = [marker.id];
                  }
                  setSelectedIds(nextSelection);
                  if (!nextSelection.includes(marker.id)) return;
                  const group = markers.filter(({ id }) => nextSelection.includes(id));
                  dragId.current = marker.id;
                  dragOrigin.current = {
                    id: marker.id,
                    grab: pointFromEvent(event),
                    x: marker.x,
                    y: marker.y,
                    markers: group,
                  };
                  setLiveMove(null);
                }}
                onClick={event=>{if(event.detail===0 && selectEnabled)setSelectedIds([marker.id]);}}
                onPointerMove={(event) => {
                  if (dragId.current === marker.id) moveMarker(marker.id, pointFromEvent(event));
                }}
                onPointerUp={() => { dragId.current = null; dragOrigin.current = null; setLiveMove(null); }}
              >
                {selectedIdSet.has(marker.id)&&<span className="facing-tick" aria-hidden="true"
                  style={{transform:`rotate(${marker.wings?marker.wings.angle-(marker.angle??0):0}deg)`}}/>}
              </button>
            ))}
            {showLabels && unitLabels.map((label) => (
              <button
                type="button"
                key={label.key}
                className={`unit-name-label ${label.side}${label.markerIds.every((id) => selectedIdSet.has(id)) ? ' selected' : ''}`}
                style={{ left: `${label.x * 100}%`, top: `${label.y * 100}%`, ...(twin ? {whiteSpace: 'pre', maxWidth: 'none', padding: '1px 3px'} : {}) }}
                onPointerDown={(event) => {if(selectEnabled){setSelectedMarkup(null);event.stopPropagation();}}}
                onClick={(event) => {
                  if(!selectEnabled)return;
                  const allSelected = label.markerIds.every((id) => selectedIdSet.has(id));
                  if (event.metaKey || event.ctrlKey) {
                    setSelectedIds((current) => allSelected
                      ? current.filter((id) => !label.markerIds.includes(id))
                      : [...new Set([...current, ...label.markerIds])]);
                  } else {
                    setSelectedIds(label.markerIds);
                  }
                }}
              >
                {label.label}
              </button>
            ))}
            {measurement && (
              <svg className="measurement-overlay" viewBox={`0 0 ${TABLE_WIDTH} ${TABLE_HEIGHT}`} aria-hidden="true">
                <line x1={measurement.start.x} y1={measurement.start.y} x2={measurement.end.x} y2={measurement.end.y} />
                <circle cx={measurement.start.x} cy={measurement.start.y} r=".35" />
                <circle cx={measurement.end.x} cy={measurement.end.y} r=".35" />
                <text
                  x={(measurement.start.x + measurement.end.x) / 2}
                  y={(measurement.start.y + measurement.end.y) / 2 - .65}
                >
                  {Math.hypot(measurement.end.x - measurement.start.x, measurement.end.y - measurement.start.y).toFixed(1)}″
                </text>
              </svg>
            )}
            {liveMove && (
              <svg className="bounded-move-overlay" viewBox={`0 0 ${TABLE_WIDTH} ${TABLE_HEIGHT}`} aria-label="Live movement measurement">
                <line x1={liveMove.start.x} y1={liveMove.start.y} x2={liveMove.end.x} y2={liveMove.end.y} />
                <circle cx={liveMove.start.x} cy={liveMove.start.y} r=".32" />
                <text x={(liveMove.start.x + liveMove.end.x) / 2} y={(liveMove.start.y + liveMove.end.y) / 2 - .6}>
                  {liveMove.distance.toFixed(1)}″ / {liveMove.maximum}″
                </text>
              </svg>
            )}
          </div>
          </section>
          {threatEnabled&&selected&&threatSettingsVisible&&<aside className="threat-sidebar" aria-label="Threat settings"><p className="threat-direction-help">Drag the white handle around the model to rotate the arrows. The purple endpoint is the overall probability selected on the left; Scout and Move are fixed; Advance (D6) and Charge (2D6) show their own distances. The dice split is illustrative; probability applies to the total.</p><ThreatCalculator value={threatSettings} onChange={setThreatSettings} label={selected.label} ruleTags={selected.ruleTags}/></aside>}
        </div>
      </div>
    </main>
  );
}
