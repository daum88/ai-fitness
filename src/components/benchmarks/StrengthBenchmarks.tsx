import React, { useEffect, useMemo, useState } from 'react';
import { Trophy, Target, BarChart2, Activity, TrendingUp } from 'lucide-react';

type Meta = {
  original?: {
    metadata: {
      units: string;
      bodyweightBuckets: string[];
      levels: string[];
    };
    muscle_groups: Record<string, string[]>;
    lifts: string[];
  };
  openpowerlifting?: {
    metadata: {
      source: string;
      processed_date: string;
      total_records: number;
      note: string;
    };
    available_lifts: string[];
    note: string;
  };
};

type LiftInput = { weight?: number; reps?: number; oneRM?: number };

const defaultLifts: Record<string, LiftInput> = {
  bench_press: {},
  squat: {},
  deadlift: {},
  overhead_press: {}
};

const StrengthBenchmarks: React.FC = () => {
  const [meta, setMeta] = useState<Meta | null>(null);
  const [sex, setSex] = useState<'male' | 'female'>('male');
  const [bodyweightKg, setBodyweightKg] = useState<number>(75);
  const [lifts, setLifts] = useState<Record<string, LiftInput>>(defaultLifts);
  const [results, setResults] = useState<any[]>([]);
  const [groupResult, setGroupResult] = useState<any | null>(null);
  const [group, setGroup] = useState<string>('upper_push');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const fetchMeta = async () => {
      const r = await fetch('/api/benchmarks/meta');
      if (r.ok) setMeta(await r.json());
    };
    fetchMeta();
  }, []);

  const availableLifts = useMemo(() => {
    const originalLifts = meta?.original?.lifts ?? [];
    const oplLifts = meta?.openpowerlifting?.available_lifts ?? [];
    const allLifts = Array.from(new Set([...originalLifts, ...oplLifts]));
    return allLifts.length > 0 ? allLifts : Object.keys(defaultLifts);
  }, [meta]);
  
  const groups = useMemo(() => {
    return Object.keys(meta?.original?.muscle_groups ?? { 
      upper_push: [], 
      upper_pull: [], 
      legs: [], 
      total_body: [] 
    });
  }, [meta]);

  const updateLift = (name: string, patch: Partial<LiftInput>) => {
    setLifts(prev => ({ ...prev, [name]: { ...prev[name], ...patch } }));
  };

  const estimate1RM = (w?: number, r?: number) => {
    if (!w) return undefined;
    const reps = r ?? 1;
    return Math.round(w * (1 + reps / 30));
  };

  const computeLiftPercentiles = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('token') || 'demo';
      const out: any[] = [];
      for (const lift of availableLifts!) {
        const li = lifts[lift];
        if (!li || (!li.oneRM && !li.weight)) continue;
        const body = li.oneRM
          ? { lift, sex, bodyweightKg, oneRepMaxKg: li.oneRM }
          : { lift, sex, bodyweightKg, weight: li.weight, reps: li.reps ?? 1 };
        const r = await fetch('/api/benchmarks/lift-percentile', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify(body)
        });
        if (r.ok) out.push(await r.json());
      }
      setResults(out);
    } finally {
      setLoading(false);
    }
  };

  const computeGroup = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('token') || 'demo';
      const body = { group, sex, bodyweightKg, lifts };
      const r = await fetch('/api/benchmarks/muscle-group', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(body)
      });
      if (r.ok) setGroupResult(await r.json());
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      {/* Data Source Info */}
      {meta && (
        <div style={{
          background: 'rgba(0, 207, 255, 0.1)',
          backdropFilter: 'blur(10px)',
          border: '1px solid rgba(0, 207, 255, 0.2)',
          borderRadius: '20px',
          padding: '24px'
        }}>
          <h4 style={{ 
            fontWeight: 600, 
            marginBottom: '8px', 
            color: '#00cfff', 
            display: 'flex', 
            alignItems: 'center', 
            gap: '8px',
            margin: '0 0 12px 0'
          }}>
            <BarChart2 className="w-4 h-4" />
            📊 Data Sources
          </h4>
          <div style={{ fontSize: '14px', color: '#bbb' }}>
            {meta.openpowerlifting && (
              <div style={{ marginBottom: '8px' }}>
                <strong style={{ color: '#fff' }}>OpenPowerlifting:</strong> {meta.openpowerlifting.metadata.total_records.toLocaleString()} competition records 
                for squat, bench, deadlift (processed {new Date(meta.openpowerlifting.metadata.processed_date).toLocaleDateString()})
              </div>
            )}
            {meta.original && (
              <div>
                <strong style={{ color: '#fff' }}>Heuristic Standards:</strong> General population estimates for overhead press and fallback data
              </div>
            )}
          </div>
        </div>
      )}

      {/* User Configuration */}
      <div style={{
        background: 'rgba(0, 0, 0, 0.4)',
        backdropFilter: 'blur(10px)',
        border: '1px solid rgba(255, 215, 0, 0.2)',
        borderRadius: '20px',
        padding: '24px'
      }}>
        <h3 style={{ 
          fontSize: '20px', 
          fontWeight: 600, 
          marginBottom: '16px', 
          color: '#FFD700',
          display: 'flex', 
          alignItems: 'center', 
          gap: '8px',
          margin: '0 0 16px 0'
        }}>
          <Activity className="w-5 h-5" />
          Your Information
        </h3>
        <div style={{ 
          display: 'grid', 
          gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', 
          gap: '16px', 
          marginBottom: '24px' 
        }}>
          <div>
            <label style={{ 
              display: 'block', 
              fontSize: '14px', 
              fontWeight: 500, 
              color: '#bbb', 
              marginBottom: '8px' 
            }}>Sex</label>
            <select 
              value={sex} 
              onChange={e => setSex(e.target.value as any)} 
              style={{
                width: '100%',
                padding: '12px',
                background: 'rgba(255, 255, 255, 0.1)',
                border: '1px solid rgba(255, 215, 0, 0.3)',
                borderRadius: '12px',
                color: '#fff',
                fontSize: '16px'
              }}
            >
              <option value="male">Male</option>
              <option value="female">Female</option>
            </select>
          </div>
          <div>
            <label style={{ 
              display: 'block', 
              fontSize: '14px', 
              fontWeight: 500, 
              color: '#bbb', 
              marginBottom: '8px' 
            }}>Bodyweight (kg)</label>
            <input 
              type="number" 
              value={bodyweightKg} 
              onChange={e => setBodyweightKg(Number(e.target.value))} 
              style={{
                width: '100%',
                padding: '12px',
                background: 'rgba(255, 255, 255, 0.1)',
                border: '1px solid rgba(255, 215, 0, 0.3)',
                borderRadius: '12px',
                color: '#fff',
                fontSize: '16px'
              }}
            />
          </div>
          <div>
            <label style={{ 
              display: 'block', 
              fontSize: '14px', 
              fontWeight: 500, 
              color: '#bbb', 
              marginBottom: '8px' 
            }}>Muscle Group</label>
            <select 
              value={group} 
              onChange={e => setGroup(e.target.value)} 
              style={{
                width: '100%',
                padding: '12px',
                background: 'rgba(255, 255, 255, 0.1)',
                border: '1px solid rgba(255, 215, 0, 0.3)',
                borderRadius: '12px',
                color: '#fff',
                fontSize: '16px'
              }}
            >
              {groups.map(g => (
                <option key={g} value={g}>{g.replaceAll('_',' ')}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Lift Inputs */}
      <div style={{
        background: 'rgba(0, 0, 0, 0.4)',
        backdropFilter: 'blur(10px)',
        border: '1px solid rgba(255, 215, 0, 0.2)',
        borderRadius: '20px',
        padding: '24px'
      }}>
        <h3 style={{ 
          fontSize: '20px', 
          fontWeight: 600, 
          marginBottom: '16px', 
          color: '#FFD700',
          display: 'flex', 
          alignItems: 'center', 
          gap: '8px',
          margin: '0 0 16px 0'
        }}>
          <BarChart2 className="w-5 h-5" />
          Enter Your Best Sets
        </h3>
        <div style={{ 
          display: 'grid', 
          gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', 
          gap: '16px' 
        }}>
          {availableLifts.map((lift: string) => (
            <div key={lift} style={{
              background: 'rgba(255, 255, 255, 0.05)',
              border: '1px solid rgba(255, 255, 255, 0.1)',
              borderRadius: '16px',
              padding: '16px'
            }}>
              <div style={{ 
                fontWeight: 500, 
                marginBottom: '12px', 
                color: '#fff',
                textTransform: 'capitalize'
              }}>
                {lift.replaceAll('_',' ')}
              </div>
              <div style={{ 
                display: 'grid', 
                gridTemplateColumns: 'repeat(3, 1fr)', 
                gap: '12px', 
                alignItems: 'end' 
              }}>
                <div>
                  <label style={{ 
                    display: 'block', 
                    fontSize: '12px', 
                    fontWeight: 500, 
                    color: '#bbb', 
                    marginBottom: '4px' 
                  }}>Weight (kg)</label>
                  <input 
                    type="number" 
                    value={lifts[lift]?.weight ?? ''} 
                    onChange={e => updateLift(lift, { weight: Number(e.target.value) })} 
                    style={{
                      width: '100%',
                      padding: '8px',
                      background: 'rgba(255, 255, 255, 0.1)',
                      border: '1px solid rgba(255, 255, 255, 0.2)',
                      borderRadius: '8px',
                      color: '#fff',
                      fontSize: '14px'
                    }}
                  />
                </div>
                <div>
                  <label style={{ 
                    display: 'block', 
                    fontSize: '12px', 
                    fontWeight: 500, 
                    color: '#bbb', 
                    marginBottom: '4px' 
                  }}>Reps</label>
                  <input 
                    type="number" 
                    value={lifts[lift]?.reps ?? ''} 
                    onChange={e => updateLift(lift, { reps: Number(e.target.value) })} 
                    style={{
                      width: '100%',
                      padding: '8px',
                      background: 'rgba(255, 255, 255, 0.1)',
                      border: '1px solid rgba(255, 255, 255, 0.2)',
                      borderRadius: '8px',
                      color: '#fff',
                      fontSize: '14px'
                    }}
                  />
                </div>
                <div>
                  <label style={{ 
                    display: 'block', 
                    fontSize: '12px', 
                    fontWeight: 500, 
                    color: '#bbb', 
                    marginBottom: '4px' 
                  }}>or 1RM</label>
                  <input 
                    type="number" 
                    value={lifts[lift]?.oneRM ?? ''} 
                    onChange={e => updateLift(lift, { oneRM: Number(e.target.value) })} 
                    style={{
                      width: '100%',
                      padding: '8px',
                      background: 'rgba(255, 255, 255, 0.1)',
                      border: '1px solid rgba(255, 255, 255, 0.2)',
                      borderRadius: '8px',
                      color: '#fff',
                      fontSize: '14px'
                    }}
                  />
                </div>
              </div>
              {lifts[lift]?.weight && (
                <div style={{
                  fontSize: '12px',
                  color: '#bbb',
                  marginTop: '8px',
                  background: 'rgba(255, 255, 255, 0.1)',
                  borderRadius: '8px',
                  padding: '4px 8px'
                }}>
                  Est. 1RM: <span style={{ fontWeight: 500, color: '#FFD700' }}>
                    {estimate1RM(lifts[lift]?.weight, lifts[lift]?.reps) ?? '-'} kg
                  </span>
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Action Buttons */}
        <div style={{ display: 'flex', gap: '12px', marginTop: '24px', paddingTop: '16px', borderTop: '1px solid rgba(255, 255, 255, 0.1)' }}>
          <button 
            onClick={computeLiftPercentiles} 
            disabled={loading} 
            style={{
              background: 'linear-gradient(135deg, #FFD700 0%, #FFA500 100%)',
              color: '#000',
              border: 'none',
              borderRadius: '16px',
              padding: '14px 24px',
              fontSize: '16px',
              fontWeight: 600,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              opacity: loading ? 0.6 : 1
            }}
          >
            <Trophy className="w-4 h-4" />
            Compute Lift Percentiles
          </button>
          <button 
            onClick={computeGroup} 
            disabled={loading} 
            style={{
              background: 'linear-gradient(135deg, #00cfff 0%, #0099cc 100%)',
              color: '#000',
              border: 'none',
              borderRadius: '16px',
              padding: '14px 24px',
              fontSize: '16px',
              fontWeight: 600,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              opacity: loading ? 0.6 : 1
            }}
          >
            <Target className="w-4 h-4" />
            Muscle Group Standing
          </button>
        </div>
      </div>

      {/* Individual Lift Results */}
      {results.length > 0 && (
        <div style={{
          background: 'rgba(0, 0, 0, 0.4)',
          backdropFilter: 'blur(10px)',
          border: '1px solid rgba(0, 255, 136, 0.2)',
          borderRadius: '20px',
          padding: '24px'
        }}>
          <h3 style={{ 
            fontSize: '20px', 
            fontWeight: 600, 
            marginBottom: '16px', 
            color: '#00ff88',
            display: 'flex', 
            alignItems: 'center', 
            gap: '8px',
            margin: '0 0 16px 0'
          }}>
            <TrendingUp className="w-5 h-5" />
            Your Lifts vs Population
          </h3>
          <div style={{ 
            display: 'grid', 
            gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', 
            gap: '16px' 
          }}>
            {results.map((r, idx) => (
              <div key={idx} style={{
                background: 'rgba(0, 255, 136, 0.1)',
                border: '1px solid rgba(0, 255, 136, 0.2)',
                borderRadius: '16px',
                padding: '16px'
              }}>
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  marginBottom: '12px'
                }}>
                  <div style={{ 
                    textTransform: 'capitalize', 
                    fontWeight: 600, 
                    color: '#fff' 
                  }}>{r.lift.replaceAll('_',' ')}</div>
                  <div style={{
                    fontSize: '12px',
                    color: '#bbb',
                    background: 'rgba(255, 255, 255, 0.1)',
                    padding: '4px 8px',
                    borderRadius: '12px'
                  }}>
                    Bucket: {r.bodyweight_bucket} kg
                  </div>
                </div>
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '12px',
                  color: '#00ff88',
                  marginBottom: '12px'
                }}>
                  <Activity className="w-5 h-5"/>
                  <div style={{ fontSize: '28px', fontWeight: 'bold' }}>
                    {r.percentile}<span style={{ fontSize: '16px' }}>th</span>
                  </div>
                  <div style={{ fontSize: '14px', color: '#bbb' }}>percentile</div>
                </div>
                <div style={{ fontSize: '14px', color: '#bbb' }}>
                  <div style={{ marginBottom: '4px' }}>
                    1RM: <span style={{ fontWeight: 600, color: '#fff' }}>{r.one_rep_max} kg</span>
                  </div>
                  {r.data_source && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                      <span style={{
                        padding: '4px 8px',
                        background: 'rgba(0, 207, 255, 0.2)',
                        color: '#00cfff',
                        borderRadius: '12px',
                        fontSize: '10px',
                        fontWeight: 500
                      }}>
                        {r.data_source === 'OpenPowerlifting' ? '🏋️ Competition Data' : '📊 Heuristic'}
                      </span>
                    </div>
                  )}
                  {r.thresholds && (
                    <div style={{
                      fontSize: '10px',
                      color: '#888',
                      marginTop: '8px',
                      paddingTop: '8px',
                      borderTop: '1px solid rgba(0, 255, 136, 0.2)'
                    }}>
                      <div style={{ 
                        display: 'grid', 
                        gridTemplateColumns: 'repeat(2, 1fr)', 
                        gap: '4px' 
                      }}>
                        <span>Novice: {r.thresholds.novice}kg</span>
                        <span>Intermediate: {r.thresholds.intermediate}kg</span>
                        <span>Advanced: {r.thresholds.advanced}kg</span>
                        <span>Elite: {r.thresholds.elite}kg</span>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Muscle Group Results */}
      {groupResult && (
        <div style={{
          background: 'rgba(0, 0, 0, 0.4)',
          backdropFilter: 'blur(10px)',
          border: '1px solid rgba(0, 207, 255, 0.2)',
          borderRadius: '20px',
          padding: '24px'
        }}>
          <h3 style={{ 
            fontSize: '20px', 
            fontWeight: 600, 
            marginBottom: '16px', 
            color: '#00cfff',
            display: 'flex', 
            alignItems: 'center', 
            gap: '8px',
            margin: '0 0 16px 0'
          }}>
            <Target className="w-5 h-5" />
            {group.replaceAll('_',' ')} Standing
            {groupResult.data_source && (
              <span style={{
                fontSize: '12px',
                padding: '4px 12px',
                background: 'rgba(0, 207, 255, 0.2)',
                color: '#00cfff',
                borderRadius: '12px',
                fontWeight: 500
              }}>
                {groupResult.data_source}
              </span>
            )}
          </h3>
          
          <div style={{
            background: 'rgba(0, 207, 255, 0.1)',
            border: '1px solid rgba(0, 207, 255, 0.2)',
            borderRadius: '16px',
            padding: '24px',
            marginBottom: '16px'
          }}>
            <div style={{ textAlign: 'center' }}>
              <div style={{
                color: '#00cfff',
                fontSize: '36px',
                fontWeight: 'bold',
                marginBottom: '8px'
              }}>
                {groupResult.average_percentile ?? '-'}
                {groupResult.average_percentile ? 'th' : ''}
              </div>
              <div style={{ color: '#bbb', fontWeight: 500 }}>Average Percentile</div>
            </div>
          </div>

          <div style={{ 
            display: 'grid', 
            gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', 
            gap: '16px' 
          }}>
            {groupResult.per_lift?.map((x: any, i: number) => (
              <div key={i} style={{
                background: 'rgba(255, 255, 255, 0.05)',
                border: '1px solid rgba(255, 255, 255, 0.1)',
                borderRadius: '16px',
                padding: '16px'
              }}>
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  marginBottom: '8px'
                }}>
                  <div style={{ 
                    textTransform: 'capitalize', 
                    fontWeight: 600, 
                    color: '#fff' 
                  }}>{x.lift.replaceAll('_',' ')}</div>
                  <div style={{ 
                    fontSize: '16px', 
                    fontWeight: 'bold', 
                    color: '#00cfff' 
                  }}>{x.percentile}th</div>
                </div>
                <div style={{ fontSize: '14px', color: '#bbb' }}>
                  <div style={{ marginBottom: '4px' }}>
                    1RM: <span style={{ fontWeight: 500, color: '#fff' }}>{x.one_rep_max} kg</span>
                  </div>
                  <div style={{ marginBottom: '8px' }}>
                    Bucket: <span style={{ fontWeight: 500 }}>{x.bodyweight_bucket} kg</span>
                  </div>
                  {x.data_source && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <span style={{
                        padding: '4px 8px',
                        background: 'rgba(0, 207, 255, 0.2)',
                        color: '#00cfff',
                        borderRadius: '12px',
                        fontSize: '10px',
                        fontWeight: 500
                      }}>
                        {x.data_source === 'OpenPowerlifting' ? '🏋️ Competition' : '📊 Heuristic'}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default StrengthBenchmarks;
