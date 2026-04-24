'use client';

import { useState, useRef, useEffect } from 'react';
import { Search, ChevronDown, Shield } from 'lucide-react';
import type { OracleTeam } from '@/lib/api-service';

interface TeamSelectorProps {
  teams: OracleTeam[];
  selectedTeam: OracleTeam | null;
  onSelect: (team: OracleTeam) => void;
  placeholder: string;
  side: 'left' | 'right';
  disabledExternalId?: number;
}

export function TeamSelector({
  teams,
  selectedTeam,
  onSelect,
  placeholder,
  side,
  disabledExternalId,
}: TeamSelectorProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);

  const filteredTeams = teams.filter(
    (team) =>
      team.externalId !== disabledExternalId &&
      (team.name.toLowerCase().includes(search.toLowerCase()) ||
        team.tag.toLowerCase().includes(search.toLowerCase())),
  );

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const borderColor = side === 'left' ? 'border-primary' : 'border-accent';
  const glowColor =
    side === 'left'
      ? 'shadow-[0_0_30px_rgba(0,212,255,0.3)]'
      : 'shadow-[0_0_30px_rgba(251,191,36,0.3)]';
  const hoverGlow =
    side === 'left'
      ? 'hover:shadow-[0_0_40px_rgba(0,212,255,0.4)]'
      : 'hover:shadow-[0_0_40px_rgba(251,191,36,0.4)]';

  const rankLabel =
    selectedTeam && selectedTeam.worldRank > 0
      ? `#${selectedTeam.worldRank}`
      : '—';

  return (
    <div ref={containerRef} className="relative w-full max-w-sm">
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className={`
          w-full p-6 rounded-xl border-2 ${borderColor} ${glowColor} ${hoverGlow}
          bg-card/50 backdrop-blur-sm transition-all duration-300
          flex flex-col items-center gap-4 group
        `}
      >
        {selectedTeam ? (
          <>
            <div
              className={`
              w-24 h-24 rounded-full bg-secondary/50 flex items-center justify-center
              border-2 ${borderColor} overflow-hidden
            `}
            >
              {selectedTeam.logo ? (
                <img
                  src={selectedTeam.logo}
                  alt={selectedTeam.name}
                  className="w-full h-full object-cover"
                />
              ) : (
                <Shield className="w-12 h-12 text-muted-foreground" />
              )}
            </div>
            <div className="text-center">
              <h3 className="text-xl font-bold text-foreground">{selectedTeam.name}</h3>
              <p className="text-sm text-muted-foreground">[{selectedTeam.tag}]</p>
              <p className="text-xs text-muted-foreground mt-1">Rank {rankLabel}</p>
            </div>
          </>
        ) : (
          <>
            <div className="w-24 h-24 rounded-full bg-secondary/30 border-2 border-dashed border-muted-foreground/50 flex items-center justify-center">
              <Shield className="w-10 h-10 text-muted-foreground/50" />
            </div>
            <div className="text-center">
              <p className="text-muted-foreground">{placeholder}</p>
              <p className="text-xs text-muted-foreground/50 mt-1">Click to search</p>
            </div>
          </>
        )}
        <ChevronDown
          className={`w-5 h-5 text-muted-foreground transition-transform ${isOpen ? 'rotate-180' : ''}`}
        />
      </button>

      {isOpen && (
        <div
          className={`
          absolute z-50 top-full mt-2 w-full
          bg-card/95 backdrop-blur-xl border border-border rounded-xl
          shadow-2xl overflow-hidden
        `}
        >
          <div className="p-3 border-b border-border">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <input
                type="text"
                placeholder="Search teams..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-10 pr-4 py-2 bg-secondary/50 border border-border rounded-lg text-foreground text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
                autoFocus
              />
            </div>
          </div>

          <div className="max-h-64 overflow-y-auto">
            {filteredTeams.length > 0 ? (
              filteredTeams.map((team) => (
                <button
                  key={team.id}
                  type="button"
                  onClick={() => {
                    onSelect(team);
                    setIsOpen(false);
                    setSearch('');
                  }}
                  className="w-full px-4 py-3 flex items-center gap-3 hover:bg-secondary/50 transition-colors"
                >
                  <div className="w-10 h-10 rounded-full bg-secondary/50 flex items-center justify-center overflow-hidden border border-border">
                    {team.logo ? (
                      <img src={team.logo} alt={team.name} className="w-full h-full object-cover" />
                    ) : (
                      <Shield className="w-5 h-5 text-muted-foreground" />
                    )}
                  </div>
                  <div className="flex-1 text-left">
                    <p className="text-sm font-medium text-foreground">{team.name}</p>
                    <p className="text-xs text-muted-foreground">
                      [{team.tag}] • id {team.externalId}
                    </p>
                  </div>
                </button>
              ))
            ) : (
              <div className="p-6 text-center text-muted-foreground">No teams found</div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
