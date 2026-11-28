"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Search } from "lucide-react";

export function HeroSearch() {
  const router = useRouter();
  const [q, setQ] = useState("");

  const buscar = (e: FormEvent) => {
    e.preventDefault();
    router.push(q.trim() ? `/buscar/?q=${encodeURIComponent(q.trim())}` : "/buscar/");
  };

  return (
    <form onSubmit={buscar} className="mt-6 flex max-w-xl overflow-hidden rounded-lg bg-white shadow-card" role="search">
      <label htmlFor="q" className="sr-only">Buscar productos</label>
      <div className="flex flex-1 items-center gap-2 px-3 text-ink-muted">
        <Search className="h-4 w-4 shrink-0" aria-hidden="true" />
        <input
          id="q"
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Buscar por producto, marca, modelo o n.º de parte..."
          className="w-full py-3 text-sm text-ink outline-none placeholder:text-ink-muted"
        />
      </div>
      <button type="submit" className="bg-brand px-5 text-sm font-semibold text-white hover:bg-brand-dark">
        Buscar
      </button>
    </form>
  );
}
