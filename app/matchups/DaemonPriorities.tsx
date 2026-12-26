/** Shared starting point for future Daemonic Incursion deployment guides. */
export default function DaemonPriorities({melee}: {melee:boolean}) {
  return <div>
    <small>DAEMONIC INCURSION　 /　 OPENING PRIORITIES</small>
    <h2>Hide first</h2>
    <p>Check both wing tips from the gun’s likely position after it moves. Keep Flesh Hounds 1 on home. Save the second pack for a gap in the screen or a point it can flip.</p>
    <p>{melee?'Skip the forward Scout block. Keep Nurglings on your side to screen charges and shut off landing space. Give the GUO two objectives it can reach from cover.':'Use Nurglings to block the most valuable Scout route. Check enemy infiltrators before placing them. Against heavy shooting, reserve the GUO and prioritise a hidden Rapid Ingress for Skarbrand.'}</p>
    <p>Walk Plaguebearers onto the natural or centre. Charge nearby chaff if it helps hold the point, or screen the countercharge. After an Advance, plan to screen. Bring Flamers to the natural behind cover.</p>
  </div>;
}
