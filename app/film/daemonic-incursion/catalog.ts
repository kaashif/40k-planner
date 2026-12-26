import { games } from "../games";
import sources from "../sources/library.json";

export type Moment = {
  time: number;
  phase: string;
  title: string;
  read: string;
  review?: string;
};
export type Match = {
  key: string;
  title: string;
  opponent: string;
  event: string;
  date: string;
  video: string;
  start: number;
  end: number;
  outcome: "Win" | "Loss";
  result: string;
  mission: string;
  members: boolean;
  focus: string;
  moments: Moment[];
};

// The clock always refers to the original broadcast, including earlier tournament rounds.
function study(key: string, start: number, end: number, focus: string): Match {
  const { title, opponent, event, date, video, outcome, result, mission, frames } = games[key];
  const moments: Moment[] = frames.map(({ time, phase, title, read }) => ({
    time, phase, title, read, review: "/film/" + key + "/#" + time,
  }));
  if (key === "austin") {
    moments.push({
      time: 6250, phase: "Roster", title: "Five monsters and two Plaguebearer units",
      read: "The broadcast lists Daemonic Incursion at 1,963 points. Stevenson has Be’lakor, the Bloodthirster, Great Unclean One, Lord of Change and Skarbrand, plus two units of Plaguebearers and one of Flesh Hounds.",
    });
    moments.sort((a, b) => a.time - b.time);
  }
  return { key, title, opponent, event, date, video, start, end, outcome, result, mission,
    members: key === "war", focus, moments };
}

function moment(time: number, phase: string, title: string, read: string): Moment {
  return { time, phase, title, read };
}

const source = sources.find(s => s.id === "KcXMDNWKEfs")!;
function commentary(time: number, phase: string, title: string): Moment {
  const note = source.notes.find(n => n.at === time)!;
  return { time, phase, title, read: note.observation, review: "/film/sources/#" + source.id + "-" + time };
}

const grey: Match = {
  key: "grey", title: "Michael Mann vs Garrett Befera", opponent: "Grey Knights",
  event: "Art of War · War Room", date: source.date, video: source.id, start: 0, end: 9248,
  outcome: "Win", result: "92–68", mission: "Take and Hold vs Priority Assets", members: true,
  focus: "Mann has two units of Bloodcrushers. With one led unit, identify which enemy threat you need them to stop before you commit them.",
  moments: [
    commentary(242, "Deployment", "Hounds guard home, Plaguebearers move out"),
    commentary(266, "Reserves", "Two ways to bring on the cavalry"),
    moment(415, "Deployment", "A safe pocket for five Strike Marines", "Befera identifies a six-inch Scout move for a five-model unit. Check how far the ruin lets that squad project a screen before the first turn."),
    moment(1343, "Daemons 1", "Make a short drop cost something", "Befera reminds Mann about a short arrival. Mann adjusts his screen so the Grey Knights will have to commit models to reach the objective."),
    moment(1988, "Grey Knights 2", "An advance can deny Rapid Ingress", "Befera considers how advancing one unit pushes back a possible arrival on this flank. Recheck the landing space after the opponent moves."),
    moment(2899, "Grey Knights 2", "Which threats are still off the table?", "As the turn ends, the players check a possible intervention, count the units still off the board and move on to secondary scoring."),
    moment(3400, "Daemons 2", "Pick the angle before rolling", "Mann compares landing positions on the flank and the charges each would leave him. The near model only tells you part of the story."),
    moment(3714, "Daemons 2", "Check the width of a Crusher base", "A possible Heroic Intervention prompts a second measurement at the ruin. The players check the gap at the actual base before resolving the fight."),
    moment(4062, "Daemons 2", "Price in the counterattack", "The players expect the Bloodcrushers to die to the unit hitting them. Follow the surviving monsters to see what the cavalry bought."),
    moment(5360, "Grey Knights 3", "One ruin or two?", "The players stop to check the layout before moving the remains of the Librarian’s unit. The answer changes which positions are available."),
    moment(6580, "Grey Knights 3", "Separate primary from the running total", "The players compare the primary points earned this round. The Grey Knights still lead on the overlay. Watch the scoring swing over the last two rounds."),
    moment(6850, "Daemons 3", "Plan where the winner finishes", "The players revisit whether better positioning could have allowed a consolidation after a kill. Check the next objective before moving the first base."),
    moment(7540, "Grey Knights 4", "Count the OC opposite Be’lakor", "Befera checks Be’lakor’s Objective Control before working through a fall back. Count the models that can finish on the marker as well as those that can reach the fight."),
    moment(8230, "Daemons 4", "Be’lakor targets the Librarian", "Watch where Be’lakor has ended up beside the ruin as Mann resolves his shooting into the Librarian."),
    moment(8589, "Grey Knights 5", "Two objectives bring Befera to 68", "Befera counts eight more points for two objectives. The players then work through the Daemons’ remaining turn."),
    moment(8678, "Final", "Mann takes 28 primary in the last two rounds", "The final card shows a 92–68 win. Primary is 45–38 to Mann. After scoring four, four and nine, he adds thirteen and fifteen in rounds four and five."),
    commentary(9188, "Debrief", "Which units could actually kill a Greater Daemon?"),
  ],
};

const manaforge: Match = {
  key: "manaforge", title: "Dave Parker vs Zac Brooks-Richardson", opponent: "Dark Angels",
  event: "Manaforge July RTT · DeepStrike Diaries", date: "2026-07-25",
  video: "yW4toymFYAs", start: 23398, end: 29331, outcome: "Loss", result: "89–93",
  mission: "Disruption vs Disruption", members: false,
  focus: "Watch how quickly a 25-point advantage disappears. Both armies play Disruption, so check the mission before using Parker’s scoring plan in Take and Hold.",
  moments: [
    moment(23620, "Deployment", "What can Scout out of cover?", "The players discuss which units can Scout. The low camera shows the route around the wall and the central pillar from the Dark Angels’ side."),
    moment(24100, "Round 1", "Check the primary before the first swing", "The broadcast shows Burden of Trust and a 10–10 start. Parker is on the right of the scoreboard throughout this game."),
    moment(24650, "Round 1", "Are the Hounds worth the attacks?", "The players discuss the wounds on the dogs and where to put attacks. The score has already moved to 27–10 for Parker."),
    moment(25200, "Scoring", "Count the two held objectives", "The players check who holds two. From above, compare the isolated red model at the bottom left with the large group across the table at the upper ruin."),
    moment(25590, "Round 2", "Where can Skarbrand answer?", "After a small adjustment to contest a point, the players discuss sending Skarbrand to deal with the threat. The overhead camera shows the routes around the central ruins."),
    moment(26470, "Round 2", "Check the gap left in the screen", "The players discuss where a Daemon can arrive as they measure across the middle. Parker leads 46–21. Look at which flank the screen leaves open."),
    moment(27000, "Round 3", "The score is level again", "The scoreboard reaches 46–46. Parker leads primary 22–11, but Brooks-Richardson leads on secondaries 25–14. Compare the positions with the last overhead view."),
    moment(28150, "Late game", "Can either side still score more primary?", "At 74–65 to Parker the players check the primary cap. Recount the points still available before choosing between a charge and a scoring play."),
    moment(28620, "Late game", "Which objective is a valid target?", "With the score at 84–77, the players discuss Beacon and picking an objective. Few models remain on the right. Check the card restrictions before counting the points."),
    moment(29020, "Final rolls", "A reroll with seven points in it", "Parker leads 89–82 on the overlay. The players discuss the impact of a failure, spend a CP and then move on to the Lord of Change."),
    moment(29235, "Final", "Dark Angels win by four", "The players confirm 93–89 to Brooks-Richardson and revisit a missed shooting opportunity. The last seven-point lead did not survive the final scoring."),
  ],
};

export const catalog: Match[] = [
  study("healy", 15505, 26453, "Start here for Skarbrand and the Skullmaster with six Bloodcrushers. Watch how the Templars’ first move opens a landing spot on the opposite flank."),
  study("parker", 26790, 36468, "Follow the two Beasts and then Be’lakor. Parker loses Skarbrand but reaches the Custodes home objective."),
  grey,
  study("war", 0, 7135, "Watch the Lord of Change move back into Be’lakor’s protection, then count the CP left for Skarbrand’s charge."),
  study("byron", 17254, 26625, "Watch how one charge reaches both Lords of Change and what happens to the remaining monsters in the counterattack."),
  study("austin", 0, 8609, "Follow the second wave of Sisters vehicles. The overlay swaps sides early. The Daemons deploy on the right. The result comes from the VOD index."),
  manaforge,
];
