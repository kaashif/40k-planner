import { catalog } from "./catalog";
import Viewer from "./Viewer";
import "./style.css";

export const metadata = {
  title: "Daemonic Incursion · Film room | 40k Field Notes",
  description: "11th edition Chaos Daemons battle reports, game starts, screenshots and tactical decisions by timestamp.",
};

export default function Page() {
  return <Viewer catalog={catalog} base={process.env.NEXT_PUBLIC_BASE_PATH ?? ""} />;
}
