import { Review } from "../Film";
import { games } from "../games";
import "../film.css";
export function generateStaticParams() {
  return Object.keys(games).map((slug) => ({ slug }));
}
type Props = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: Props) {
  return { title: games[(await params).slug].title + " · Daemon film room" };
}
export default async function Page({ params }: Props) {
  return <Review slug={(await params).slug} />;
}
