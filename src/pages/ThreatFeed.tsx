import { useState, useEffect, useMemo } from "react";
import { FilterBar } from "@/components/FilterBar";
import { Threat, ThreatCard, ThreatSeverity } from "@/components/ThreatCard";
import { EmailThreatButton } from "@/components/EmailThreatButton";

const ThreatFeed = () => {
  const loadSettings = () => {
    try {
      const settings = localStorage.getItem("threatFeedSettings");
      if (settings) {
        const parsedSettings = JSON.parse(settings);
        setSeverityFilter(parsedSettings.defaultSeverityFilter);
        setTimeFilter(parsedSettings.defaultTimeFilter);
        return parsedSettings;
      }
    } catch (error) {
      console.error("Error loading settings:", error);
    }
    return null;
  };

  const [threats, setThreats] = useState<Threat[]>([]);
  const [severityFilter, setSeverityFilter] = useState<ThreatSeverity | "all">("all");
  const [timeFilter, setTimeFilter] = useState("all");
  const [selectedThreat, setSelectedThreat] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [expandedView, setExpandedView] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    const settings = loadSettings();
    if (settings) {
      setExpandedView(settings.expandedView);
    }
  }, []);

  useEffect(() => {
    const fetchThreats = async () => {
      setIsLoading(true);
      setError(null);
      try {
        const response = await fetch("https://dks3qh7t-5000.inc1.devtunnels.ms/");
        if (!response.ok) throw new Error("Failed to fetch threats");
        const data = await response.json();
        setThreats(data);
      } catch (err: any) {
        setError(err.message || "Unknown error");
      } finally {
        setIsLoading(false);
      }
    };
    fetchThreats();
    // Optionally, poll every X seconds for real-time updates:
    // const interval = setInterval(fetchThreats, 60000);
    // return () => clearInterval(interval);
  }, []);

  // Filtering logic (optimized with useMemo)
  const filteredThreats = useMemo(() => {
    return threats.filter((threat) => {
      // Search filter
      const matchesSearch =
        threat.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        threat.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (threat.source && threat.source.toLowerCase().includes(searchQuery.toLowerCase()));
      if (!matchesSearch) return false;
      // Severity filter
      if (severityFilter !== "all" && threat.severity !== severityFilter) return false;
      // Date filter
      if (timeFilter !== "all") {
        const now = new Date();
        const published = new Date(threat.datePublished);
        if (timeFilter === "24h" && (now.getTime() - published.getTime()) > 24 * 60 * 60 * 1000) return false;
        if (timeFilter === "7d" && (now.getTime() - published.getTime()) > 7 * 24 * 60 * 60 * 1000) return false;
        if (timeFilter === "30d" && (now.getTime() - published.getTime()) > 30 * 24 * 60 * 60 * 1000) return false;
        if (timeFilter === "90d" && (now.getTime() - published.getTime()) > 90 * 24 * 60 * 60 * 1000) return false;
      }
      return true;
    });
  }, [threats, searchQuery, severityFilter, timeFilter]);

  return (
    <div className="container px-4 py-8 max-w-7xl mx-auto">
      <div className="flex flex-col space-y-3 mb-8">
        <h1 className="text-3xl font-bold tracking-tight">Threat Feed</h1>
        <p className="text-muted-foreground">
          Browse and analyze the latest security threats and vulnerabilities
        </p>
        <input
          type="text"
          placeholder="Search threats..."
          value={searchQuery}
          onChange={e => setSearchQuery(e.target.value)}
          className="mt-2 px-3 py-2 border rounded w-full max-w-md"
        />
      </div>
      <FilterBar
        severityFilter={severityFilter}
        timeFilter={timeFilter}
        onSeverityChange={setSeverityFilter}
        onTimeChange={setTimeFilter}
      />
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="bg-muted/30 h-64 rounded-lg animate-pulse" />
          ))}
        </div>
      ) : error ? (
        <div className="text-red-500 text-center py-8">{error}</div>
      ) : (
        <>
          {selectedThreat ? (
            <div className="mb-6">
              <button
                onClick={() => setSelectedThreat(null)}
                className="text-sm hover:underline mb-4 inline-flex items-center"
              >
                ← Back to all threats
              </button>
              <div className="mb-4">
                <EmailThreatButton 
                  threat={threats.find((t) => t.id === selectedThreat)!} 
                />
              </div>
              <ThreatCard
                threat={{
                  ...threats.find((t) => t.id === selectedThreat)!,
                  cvssScore:
                    threats.find((t) => t.id === selectedThreat)!.cvssScore ??
                    "N/A"
                }}
                expanded={true}
              />
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 grid-animate">
              {filteredThreats.length > 0 ? (
                filteredThreats.map((threat) => (
                  <div key={threat.id} className="flex flex-col">
                    <ThreatCard
                      threat={{
                        ...threat,
                        cvssScore: threat.cvssScore ?? "N/A"
                      }}
                      onClick={() => setSelectedThreat(threat.id)}
                      expanded={expandedView}
                    />
                    {expandedView && (
                      <div className="mt-2">
                        <EmailThreatButton threat={threat} />
                      </div>
                    )}
                  </div>
                ))
              ) : (
                <div className="col-span-3 text-center py-12">
                  <p className="text-muted-foreground">
                    No threats found matching your filters. Try adjusting your criteria.
                  </p>
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default ThreatFeed;
