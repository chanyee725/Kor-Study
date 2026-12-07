import { Link } from "react-router-dom";
import { ar } from "@/lib/ar";

export default function NotFound() {
  return (
    <div className="py-16 text-center">
      <p className="text-muted-foreground">{ar.notFound}</p>
      <Link to="/" className="mt-4 inline-block text-primary underline">
        {ar.home}
      </Link>
    </div>
  );
}
