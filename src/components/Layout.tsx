import { ArrowRight, Settings } from "lucide-react";
import { useState } from "react";
import { Link, Outlet, useLocation, useNavigate } from "react-router-dom";
import DayPlayer from "@/components/DayPlayer";
import SettingsDrawer from "@/components/SettingsDrawer";
import { ar } from "@/lib/ar";
import { parseDay } from "@/lib/words";

export default function Layout() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const day = parseDay(/^\/day\/(\d+)/.exec(pathname)?.[1]);
  const isHome = pathname === "/";

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col">
      <header className="sticky top-0 z-10 flex items-center justify-between bg-background/90 px-4 py-3 backdrop-blur">
        {isHome ? (
          <Link to="/" className="text-lg font-bold">
            {ar.appName}
          </Link>
        ) : (
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="-ms-2 flex items-center gap-1 rounded-md px-2 py-1 text-sm text-muted-foreground active:bg-muted"
          >
            <ArrowRight className="size-4" aria-hidden />
            {ar.back}
          </button>
        )}
        <div className="flex items-center gap-1">
          {!isHome && (
            <Link to="/wrong" className="rounded-md px-2 py-1 text-sm text-muted-foreground active:bg-muted">
              {ar.wrong}
            </Link>
          )}
          <button
            type="button"
            aria-label={ar.settings}
            onClick={() => setOpen(true)}
            className="rounded-md p-2 text-muted-foreground active:bg-muted"
          >
            <Settings className="size-5" />
          </button>
        </div>
      </header>
      <main className={`flex-1 px-4 ${day ? "pb-28" : "pb-8"}`}>
        <Outlet />
      </main>
      {day && <DayPlayer day={day} />}
      <SettingsDrawer open={open} onOpenChange={setOpen} />
    </div>
  );
}
