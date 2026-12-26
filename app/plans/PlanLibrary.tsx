'use client';

import Link from 'next/link';
import NamedPlanLinks from './NamedPlanLinks';
import { useMemo, useState, useSyncExternalStore } from 'react';
import layoutsData from '../../public/reference/11th-edition/data/event-layouts.json';
import deploymentPlans from '../../public/reference/11th-edition/plans/index.json';

import {mapPage, openingFor, openingKey, openingUrl, pair} from '../planner/openings';

const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? '';

function subscribeToLocalSaves(callback: () => void) {
  window.addEventListener('storage', callback);
  return () => window.removeEventListener('storage', callback);
}

function localSaveSnapshot() {
  return ['necrons','thousand-sons','daemons'].flatMap(army => layoutsData.layouts
    .flatMap(({id}) => {
      const key = army==='necrons' ? 'deployment-planner:v2:'+id : 'deployment-planner:v3:'+army+':'+id;
      const saved = localStorage.getItem(key)!==null ? [army+':'+id] : [];
      if(army==='daemons' && openingFor(id)==='votann' && localStorage.getItem(openingKey(id,true))!==null) saved.push(army+':'+id+':guns');
      return saved;
    })).join(',');
}

export default function PlanLibrary() {
  const [army,setArmy] = useState('daemons');
  const savedSnapshot = useSyncExternalStore(subscribeToLocalSaves, localSaveSnapshot, () => '');
  const savedLayouts = useMemo(() => new Set(savedSnapshot.split(',').filter(s=>s.startsWith(`${army}:`)).map(s=>s.slice(army.length+1))), [savedSnapshot,army]);
  const plannedLayouts = useMemo(() => new Map((army==='necrons'?deploymentPlans.plans:[]).map((plan) => [plan.layoutId, plan])), [army]);
  const matchups = useMemo(() => {
    const grouped = new Map<string, typeof layoutsData.layouts>();
    for (const layout of layoutsData.layouts) {
      const key = `${layout.attacker.forceDisposition} vs ${layout.defender.forceDisposition}`;
      grouped.set(key, [...(grouped.get(key) ?? []), layout]);
    }
    return [...grouped.entries()];
  }, []);

  return (
    <main className="plan-library-shell">
      <header className="planner-header">
        <div>
          <Link href="/">VOD analysis</Link>
          <Link href="/missions/">← Missions</Link>
          <h1>Deployment plan library</h1>
          <p>Every objective matchup and official layout. Bundled plans and local browser saves are marked.</p>
        </div>
      </header>
      <NamedPlanLinks/>
      <label>Army <select aria-label="Army" value={army} onChange={e=>setArmy(e.target.value)}><option value="daemons">Daemonic Incursion · 2,000</option><option value="thousand-sons">Somehow...Magnus returned</option><option value="necrons">Brighton Necrons</option></select></label>
      <div className="plan-library-summary">
        <strong>{army==='daemons'?9:plannedLayouts.size} bundled plans</strong>
        <span>{savedLayouts.size} openings saved locally</span>
      </div>
      <div className="plan-matchup-grid">
        {matchups.map(([matchup, layouts]) => (
          <section className="plan-matchup" key={matchup}>
            <h2>{matchup}</h2>
            <div className="plan-layout-row">
              {layouts.map((layout) => {
                const page = String(layout.pdfPage).padStart(2, '0');
                const bundled = plannedLayouts.get(layout.id);
                const study = army==='daemons' && openingFor(layout.id);
                const saved = savedLayouts.has(layout.id);
                const guns = study==='votann' && savedLayouts.has(layout.id+':guns');
                const art = study ? mapPage(layout.id,page) : page;
                const image = study && layout.id===pair+'c' ? basePath+'/daemons-votann/c.svg' : basePath+'/reference/11th-edition/maps/layout-'+art+'.jpg';
                return (
                  <div key={layout.id}><Link className={`plan-layout-card${study || bundled || saved ? ' planned' : ''}`} href={study?openingUrl(layout.id,false):`/planner/?layout=${layout.id}&army=${army}`}>
                    <img
                      src={bundled ? `${basePath}/reference/11th-edition/plans/${bundled.preview}` : image}
                      alt=""
                    />
                    <span><strong>Layout {layout.layout}</strong><small>{saved ? 'Local plan' : study==='votann'?'Lighter fire':bundled || study ? 'Bundled plan' : 'Not planned yet'}</small></span>
                  </Link>
                  {study==='votann'&&<Link href={openingUrl(layout.id,true)}>Heavy fire{guns?' · saved':''} →</Link>}</div>
                );
              })}
            </div>
          </section>
        ))}
      </div>
    </main>
  );
}
