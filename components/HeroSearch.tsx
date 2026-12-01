"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Search } from "lucide-react";

export function HeroSearch({ className = "" }: { className?: string }) {
  const router = useRouter();
  const [q, setQ] = useState("");

  const buscar = (e: FormEvent) => {
    e.preventDefault();
    router.push(q.trim() ? `/buscar/?q=${encodeURIComponent(q.trim())}` : "/buscar/");
  };

  return (
    <form onSubmit={buscar} className={`flex overflow-hidden rounded-full bg-white shadow-sm ${className}`} role="search">
      <label htmlFor="q" className="sr-only">Buscar productos</label>
      <div className="flex flex-1 items-center gap-2 pl-4 text-ink-muted">
        <Search className="h-4 w-4 shrink-0" aria-hidden="true" />
        <input
          id="q"
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Busca productos o tiendas"
          className="w-full min-w-0 bg-transparent py-2.5 text-sm text-ink outline-none placeholder:text-ink-muted"
        />
      </div>
      <button type="submit" className="m-1 rounded-full bg-ink px-4 text-sm font-semibold text-white hover:bg-ink-soft">
        Buscar
      </button>
    </form>
  );
}
