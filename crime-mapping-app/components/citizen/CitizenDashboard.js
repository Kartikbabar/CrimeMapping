// components/citizen/CitizenDashboard.js
'use client';
import { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { ComplaintService, CommunityAlertService, FileService } from '@/lib/firebase';
import { useRouter } from 'next/navigation';
import dynamic from 'next/dynamic';
import Link from 'next/link';

const CrimeMap = dynamic(() => import('../dashboard/CrimeMap'), {
    ssr: false,
    loading: () => <div style={{ height: '500px', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f8fafc', borderRadius: '1rem', color: '#64748b' }}>Loading Map...</div>
});

const LegalAdvisor = dynamic(() => import('../LegalAdvisor'), {
    ssr: false,
    loading: () => <div style={{ height: '400px', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#1e293b', borderRadius: '1rem', color: '#94a3b8' }}>Loading AI Advisor...</div>
});

const CitizenDashboard = () => {
    const { user, logout } = useAuth();
    const router = useRouter();
    const [activeTab, setActiveTab] = useState('home');
    const [location, setLocation] = useState(null);
    const [complaints, setComplaints] = useState([]);
    const [nearbyCrimes, setNearbyCrimes] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showReportModal, setShowReportModal] = useState(false);
    const [digitalReceipt, setDigitalReceipt] = useState(null);
    const [areaFilter, setAreaFilter] = useState('All Maharashtra');
    const [showAreaConcernModal, setShowAreaConcernModal] = useState(false);
    const [newAreaConcern, setNewAreaConcern] = useState({
        type: 'Poor Lighting',
        description: '',
        location: ''
    });
    const [communityAlerts, setCommunityAlerts] = useState([]);
    const [lostFoundItems, setLostFoundItems] = useState([]);
    const [showLostFoundModal, setShowLostFoundModal] = useState(false);
    const [newLostFound, setNewLostFound] = useState({ type: 'Lost', item: '', description: '', location: '', contact: '' });
    const [safetyCheckIn, setSafetyCheckIn] = useState({ message: '', notifyContacts: [] });
    const [showCheckInModal, setShowCheckInModal] = useState(false);
    const [publicAnnouncements, setPublicAnnouncements] = useState([]);

    const [newComplaint, setNewComplaint] = useState({
        type: '',
        description: '',
        location: '',
        time: '',
        district: '',
        evidenceAttached: false,
        evidenceFile: null
    });

    const styles = {
        container: { minHeight: '100vh', background: '#0f172a', color: '#f8fafc', fontFamily: "'Inter', sans-serif" },
        header: { position: 'fixed', top: 0, left: 0, right: 0, height: '70px', background: 'rgba(15, 23, 42, 0.9)', backdropFilter: 'blur(10px)', borderBottom: '1px solid #1e293b', display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0 2rem', zIndex: 1000 },
        welcomeSub: { color: '#94a3b8', fontSize: '0.85rem' },
        nav: { position: 'fixed', bottom: '2rem', left: '50%', transform: 'translateX(-50%)', background: 'rgba(30, 41, 59, 0.8)', backdropFilter: 'blur(10px)', padding: '0.5rem', borderRadius: '1.5rem', display: 'flex', gap: '0.5rem', border: '1px solid #334155', boxShadow: '0 10px 25px -5px rgba(0,0,0,0.3)', zIndex: 1000 },
        navBtn: (active) => ({ padding: '0.75rem 1.5rem', border: 'none', borderRadius: '1rem', background: active ? '#3b82f6' : 'transparent', color: active ? 'white' : '#94a3b8', fontWeight: '600', cursor: 'pointer', transition: 'all 0.2s', display: 'flex', alignItems: 'center', gap: '0.5rem' }),
        main: { paddingTop: '70px', paddingBottom: '100px', maxWidth: '1400px', margin: '0 auto', padding: '90px 2rem 100px' },
        mapContainer: { height: '70vh', background: '#1e293b', borderRadius: '1.5rem', overflow: 'hidden', border: '1px solid #334155', position: 'relative' },
        mapOverlay: { position: 'absolute', top: '1rem', left: '1rem', zIndex: 500, display: 'flex', flexDirection: 'column', gap: '1rem' },
        filterPanel: { background: 'rgba(15, 23, 42, 0.9)', padding: '1rem', borderRadius: '1rem', border: '1px solid #334155', backdropFilter: 'blur(10px)' },
        legend: { position: 'absolute', bottom: '2rem', left: '1rem', background: 'rgba(15, 23, 42, 0.9)', padding: '1rem', borderRadius: '1rem', border: '1px solid #334155', zIndex: 500 },
        legendItem: { display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.75rem', marginBottom: '0.5rem' },
        reportBtn: { background: '#ef4444', color: 'white', border: 'none', padding: '0.75rem 1.5rem', borderRadius: '0.75rem', fontWeight: '700', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.5rem', boxShadow: '0 4px 12px rgba(239, 68, 68, 0.3)' },
        modal: { position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.8)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 2000, padding: '2rem' },
        modalContent: { background: '#1e293b', width: '100%', maxWidth: '600px', borderRadius: '1.5rem', padding: '2rem', border: '1px solid #334155' },
        input: { background: '#0f172a', border: '1px solid #334155', borderRadius: '0.5rem', padding: '0.75rem', color: 'white', width: '100%' },
        uploadBtn: { border: '2px dashed #334155', padding: '2rem', borderRadius: '0.75rem', textAlign: 'center', cursor: 'pointer', color: '#94a3b8' },
        botIcon: { position: 'fixed', bottom: '2rem', right: '2rem', width: '60px', height: '60px', background: '#3b82f6', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.5rem', cursor: 'pointer', boxShadow: '0 4px 12px rgba(59, 130, 246, 0.4)', zIndex: 1000 },
        receipt: { background: '#dcfce7', color: '#166534', padding: '1.5rem', borderRadius: '1rem', marginTop: '1rem', border: '1px solid #b91c1c' }
    };

    useEffect(() => {
        if (navigator.geolocation) {
            navigator.geolocation.getCurrentPosition(
                (pos) => setLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
                () => console.log('Location access denied')
            );
        }

        if (user?.uid) {
            const unsubComplaints = ComplaintService.subscribeToMyComplaints(user.uid, (data) => {
                setComplaints(data);
                setLoading(false);
            });
            const unsubCrimes = ComplaintService.subscribeToLocalCrime(user.district || 'Pune', (data) => {
                setNearbyCrimes(data);
            });
            const unsubAlerts = CommunityAlertService.subscribeToDistrictReports(user.district || 'Mumbai', (data) => {
                setCommunityAlerts(data);
            });
            
            // Initialize mock data for Lost & Found and Announcements
            setLostFoundItems([
                { type: 'Lost', item: 'Black Wallet', description: 'Lost near Metro station', location: 'Kothrud Metro', contact: '9876543210', createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString() },
                { type: 'Found', item: 'Keys', description: 'Found set of keys with keychain', location: 'Pune Station', contact: '9123456789', createdAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString() },
                { type: 'Lost', item: 'Mobile Phone', description: 'Samsung phone, black case', location: 'FC Road', contact: '9988776655', createdAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString() }
            ]);
            
            setPublicAnnouncements([
                { title: 'Traffic Diversion Notice', message: 'Due to road repairs, traffic will be diverted on MG Road from 10 PM to 6 AM for the next 3 days.', date: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString() },
                { title: 'Community Safety Meeting', message: 'Join us for a community safety meeting at the local police station this Saturday at 4 PM.', date: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString() },
                { title: 'New CCTV Installation', message: 'CCTV cameras have been installed in the market area for enhanced security.', date: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString() }
            ]);
            
            return () => { unsubComplaints(); unsubCrimes(); unsubAlerts(); };
        }
    }, [user]);

    const handleLogout = async () => {
        const result = await logout();
        if (result.success) router.push('/auth');
    };

    const handleReportSubmit = async (e) => {
        e.preventDefault();
        if (!newComplaint.evidenceFile) { alert('Digital evidence (Photo/Video) is mandatory.'); return; }
        try {
            const receiptId = 'RCPT-' + Math.random().toString(36).substr(2, 9).toUpperCase();

            // Robust File Upload
            const uploadResult = await FileService.uploadFile(newComplaint.evidenceFile, 'public_complaints');

            await ComplaintService.createComplaint({
                ...newComplaint,
                uid: user.uid,
                receiptId,
                userName: user.fullName,
                district: areaFilter === 'All Maharashtra' ? (user.district || 'Mumbai') : areaFilter,
                createdAt: new Date().toISOString(),
                evidenceUrl: uploadResult?.url || '',
                evidenceName: uploadResult?.name || '',
                status: 'pending',
                statusHistory: [
                    { status: 'Filed', date: new Date().toISOString(), note: 'Digital report received and receipt generated.' }
                ]
            });
            setDigitalReceipt(receiptId);
            setNewComplaint({ type: '', description: '', location: '', time: '', district: '', evidenceAttached: false, evidenceFile: null });
            setTimeout(() => { setShowReportModal(false); setDigitalReceipt(null); setActiveTab('complaints'); }, 5000);
        } catch (err) { console.error(err); }
    };

    const handleAreaConcernSubmit = async (e) => {
        e.preventDefault();
        try {
            await CommunityAlertService.reportConcern({
                ...newAreaConcern,
                uid: user.uid,
                userName: user.fullName,
                district: areaFilter === 'All Maharashtra' ? (user.district || 'Mumbai') : areaFilter,
                lat: location?.lat || 19.0760,
                lng: location?.lng || 72.8777
            });
            setShowAreaConcernModal(false);
            setNewAreaConcern({ type: 'Poor Lighting', description: '', location: '' });
            alert("Area concern reported. Police units in your district have been notified.");
        } catch (err) { console.error(err); }
    };

    const renderTicker = (status) => {
        const steps = ['Filed', 'Assigned', 'Investigation', 'Charge Sheet'];
        const currentIdx = status === 'pending' ? 0 : status === 'assigned' ? 1 : status === 'investigating' ? 2 : status === 'resolved' ? 3 : 0;

        return (
            <div style={{ display: 'flex', gap: '4px', marginTop: '1rem' }}>
                {steps.map((step, idx) => (
                    <div key={step} style={{ flex: 1 }}>
                        <div style={{ height: '4px', background: idx <= currentIdx ? '#3b82f6' : '#334155', borderRadius: '2px', marginBottom: '4px' }} />
                        <div style={{ fontSize: '0.6rem', color: idx <= currentIdx ? '#3b82f6' : '#64748b', fontWeight: '800', textAlign: 'center' }}>{step.toUpperCase()}</div>
                    </div>
                ))}
            </div>
        );
    };

    return (
        <div style={styles.container}>
            <header style={styles.header}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                    <div style={{ background: '#3b82f6', padding: '0.5rem', borderRadius: '0.75rem', fontWeight: '800' }}>S</div>
                    <div>
                        <div style={{ fontWeight: '700', color: '#f8fafc' }}>Sentinel Public Portal</div>
                        <div style={styles.welcomeSub}>Maharashtra State Police Collaboration</div>
                    </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem' }}>
                    <div style={{ textAlign: 'right' }}>
                        <div style={{ fontWeight: '600', fontSize: '0.9rem' }}>{user?.fullName}</div>
                        <div style={{ fontSize: '0.7rem', color: '#94a3b8' }}>Verified Citizen</div>
                    </div>
                    <button onClick={handleLogout} style={{ background: 'transparent', border: '1px solid #334155', color: '#94a3b8', padding: '0.5rem 1rem', borderRadius: '0.5rem', cursor: 'pointer' }}>Logout</button>
                </div>
            </header>

            <nav style={styles.nav}>
                <button onClick={() => setActiveTab('home')} style={styles.navBtn(activeTab === 'home')}>🏠 Home</button>
                <button onClick={() => setActiveTab('community')} style={styles.navBtn(activeTab === 'community')}>👥 Community</button>
                <button onClick={() => setActiveTab('safety')} style={styles.navBtn(activeTab === 'safety')}>🛡️ Safety</button>
                <button onClick={() => setActiveTab('complaints')} style={styles.navBtn(activeTab === 'complaints')}>📋 My Complaints</button>
                <button onClick={() => setActiveTab('legal')} style={styles.navBtn(activeTab === 'legal')}>⚖️ Legal</button>
                <button onClick={() => setActiveTab('sos')} style={styles.navBtn(activeTab === 'sos')}>🚨 SOS</button>
            </nav>

            <main style={styles.main}>
                {activeTab === 'home' && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
                        {/* Quick Stats Widgets */}
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem' }}>
                            <div style={{ background: '#1e293b', padding: '1.5rem', borderRadius: '1rem', border: '1px solid #334155', textAlign: 'center' }}>
                                <div style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>🛡️</div>
                                <div style={{ fontSize: '1.8rem', fontWeight: '900', color: '#10b981', marginBottom: '0.25rem' }}>85%</div>
                                <div style={{ fontSize: '0.75rem', color: '#94a3b8', textTransform: 'uppercase' }}>Area Safety Score</div>
                            </div>
                            <div style={{ background: '#1e293b', padding: '1.5rem', borderRadius: '1rem', border: '1px solid #334155', textAlign: 'center' }}>
                                <div style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>📊</div>
                                <div style={{ fontSize: '1.8rem', fontWeight: '900', color: '#3b82f6', marginBottom: '0.25rem' }}>{nearbyCrimes.length}</div>
                                <div style={{ fontSize: '0.75rem', color: '#94a3b8', textTransform: 'uppercase' }}>Incidents This Month</div>
                            </div>
                            <div style={{ background: '#1e293b', padding: '1.5rem', borderRadius: '1rem', border: '1px solid #334155', textAlign: 'center' }}>
                                <div style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>🚔</div>
                                <div style={{ fontSize: '1.8rem', fontWeight: '900', color: '#f59e0b', marginBottom: '0.25rem' }}>3</div>
                                <div style={{ fontSize: '0.75rem', color: '#94a3b8', textTransform: 'uppercase' }}>Nearby Stations</div>
                            </div>
                            <div style={{ background: '#1e293b', padding: '1.5rem', borderRadius: '1rem', border: '1px solid #334155', textAlign: 'center' }}>
                                <div style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>✅</div>
                                <div style={{ fontSize: '1.8rem', fontWeight: '900', color: '#10b981', marginBottom: '0.25rem' }}>{complaints.filter(c => c.status === 'resolved').length}</div>
                                <div style={{ fontSize: '0.75rem', color: '#94a3b8', textTransform: 'uppercase' }}>Resolved Cases</div>
                            </div>
                        </div>

                        {/* Safety Tip of the Day */}
                        <div style={{ background: 'linear-gradient(135deg, rgba(59, 130, 246, 0.1), rgba(16, 185, 129, 0.1))', padding: '1.5rem', borderRadius: '1rem', border: '1px solid #3b82f644', display: 'flex', gap: '1rem', alignItems: 'start' }}>
                            <div style={{ fontSize: '2rem' }}>💡</div>
                            <div style={{ flex: 1 }}>
                                <div style={{ fontWeight: '800', color: '#3b82f6', marginBottom: '0.5rem', fontSize: '0.85rem', textTransform: 'uppercase' }}>Safety Tip of the Day</div>
                                <div style={{ color: '#e2e8f0', fontSize: '1rem', lineHeight: '1.6' }}>
                                    {nearbyCrimes.some(c => c.type?.includes('Theft')) 
                                        ? 'Lock your vehicles and keep valuables out of sight. Most thefts occur when items are visible.'
                                        : 'Always share your location with trusted contacts when traveling alone, especially at night.'}
                                </div>
                            </div>
                        </div>

                        <div style={styles.mapContainer}>
                            <div style={styles.mapOverlay}>
                                <button style={styles.reportBtn} onClick={() => setShowReportModal(true)}>
                                    📍 Report Incident at My Location
                                </button>
                                <button
                                    style={{ ...styles.reportBtn, background: '#f59e0b', color: '#020617' }}
                                    onClick={() => setShowAreaConcernModal(true)}
                                >
                                    ⚠️ Mark Area as Unsafe / Concern
                                </button>
                                <div style={styles.filterPanel}>
                                    <div style={{ fontSize: '0.75rem', fontWeight: '700', color: '#94a3b8', marginBottom: '0.5rem', textTransform: 'uppercase' }}>Area Filter</div>
                                    <select
                                        style={{ ...styles.input, padding: '0.5rem' }}
                                        value={areaFilter}
                                        onChange={(e) => setAreaFilter(e.target.value)}
                                    >
                                        <option>All Maharashtra</option>
                                        <option>Mumbai</option>
                                        <option>Pune</option>
                                        <option>Nagpur</option>
                                        <option>Thane</option>
                                        <option>Nashik</option>
                                    </select>
                                </div>
                            </div>

                            <div style={styles.legend}>
                                <div style={{ fontSize: '0.8rem', fontWeight: '800', marginBottom: '0.75rem', color: '#f8fafc' }}>MAP LEGEND</div>
                                <div style={styles.legendItem}><div style={{ width: '12px', height: '12px', borderRadius: '50%', background: '#ef4444' }}></div> Violent Crime</div>
                                <div style={styles.legendItem}><div style={{ width: '12px', height: '12px', borderRadius: '50%', background: '#f59e0b' }}></div> Theft/Burglary</div>
                                <div style={styles.legendItem}><div style={{ width: '12px', height: '12px', borderRadius: '50%', background: '#10b981' }}></div> Safe / High Patrol</div>
                            </div>

                            <CrimeMap
                                userRole="citizen"
                                userDistrict={areaFilter === 'All Maharashtra' ? (user?.district || 'Mumbai') : areaFilter}
                            />
                        </div>
                    </div>
                )}

                {activeTab === 'complaints' && (
                    <div style={{ display: 'grid', gap: '1.5rem' }}>
                        <h1 style={{ margin: 0, fontSize: '2rem', fontWeight: '900' }}>CASE INVESTIGATION JOURNEY</h1>
                        {complaints.length === 0 ? (
                            <div style={{ padding: '4rem', textAlign: 'center', background: '#1e293b', borderRadius: '1rem', border: '1px solid #334155' }}>
                                <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>📂</div>
                                <div style={{ color: '#94a3b8' }}>No active complaints found. Use the map to report an incident.</div>
                            </div>
                        ) : (
                            complaints.map(c => (
                                <div key={c.id} style={{ background: '#1e293b', padding: '2rem', borderRadius: '1.5rem', border: '1px solid #334155' }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start' }}>
                                        <div>
                                            <div style={{ color: '#3b82f6', fontWeight: '900', fontSize: '0.75rem', marginBottom: '0.5rem', letterSpacing: '1px' }}>VERIFIED RECEIPT: {c.receiptId || c.id.slice(-8).toUpperCase()}</div>
                                            <h3 style={{ fontSize: '1.4rem', fontWeight: '800', margin: '0 0 0.5rem 0' }}>{c.type}</h3>
                                            <div style={{ fontSize: '0.9rem', color: '#94a3b8' }}>{c.location} • {new Date(c.createdAt).toLocaleDateString()}</div>
                                        </div>
                                        <div style={{
                                            padding: '0.6rem 1.2rem',
                                            borderRadius: '2rem',
                                            fontSize: '0.75rem',
                                            fontWeight: '900',
                                            background: c.status === 'pending' ? 'rgba(245, 158, 11, 0.1)' : 'rgba(16, 185, 129, 0.1)',
                                            color: c.status === 'pending' ? '#f59e0b' : '#10b981',
                                            border: `1px solid ${c.status === 'pending' ? '#f59e0b44' : '#10b98144'}`
                                        }}>
                                            {c.status?.toUpperCase() || 'FILED'}
                                        </div>
                                    </div>

                                    {renderTicker(c.status)}

                                    {c.evidenceUrl && (
                                        <div style={{ marginTop: '1.5rem', padding: '1rem', background: '#0f172a', borderRadius: '1rem', display: 'flex', alignItems: 'center', gap: '1rem' }}>
                                            <span style={{ fontSize: '1.2rem' }}>📎</span>
                                            <div style={{ fontSize: '0.85rem' }}>
                                                <div style={{ fontWeight: '700' }}>Digital Evidence Secured</div>
                                                <div style={{ color: '#64748b' }}>{c.evidenceName}</div>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            ))
                        )}
                    </div>
                )}

                {activeTab === 'legal' && (
                    <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 3fr) minmax(0, 1fr)', gap: '2rem' }}>
                        <div style={{ minWidth: 0 }}>
                            <LegalAdvisor />
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
                            <div style={{ background: '#1e293b', padding: '2rem', borderRadius: '1.5rem', border: '1px solid #334155' }}>
                                <h3 style={{ color: '#3b82f6', marginBottom: '1rem', fontSize: '1.1rem' }}>🏛️ Quick Legal Reference</h3>
                                <p style={{ color: '#94a3b8', fontSize: '0.9rem', lineHeight: '1.6', marginBottom: '1.5rem' }}>
                                    Standard procedural protocols under the Bharatiya Nyaya Sanhita (BNS).
                                </p>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                                    <div style={{ fontSize: '0.85rem', color: '#f1f5f9', background: '#0f172a', padding: '0.75rem', borderRadius: '0.5rem', border: '1px solid #1e293b' }}>
                                        <strong>Zero FIR (Sec 154)</strong>: File at ANY station, regardless of jurisdiction.
                                    </div>
                                    <div style={{ fontSize: '0.85rem', color: '#f1f5f9', background: '#0f172a', padding: '0.75rem', borderRadius: '0.5rem', border: '1px solid #1e293b' }}>
                                        <strong>Right to Bail</strong>: Mandatory for bailable offenses under Sec 436 CrPC.
                                    </div>
                                    <div style={{ fontSize: '0.85rem', color: '#f1f5f9', background: '#0f172a', padding: '0.75rem', borderRadius: '0.5rem', border: '1px solid #1e293b' }}>
                                        <strong>Legal Aid</strong>: Free aid available via DLSA for eligible citizens.
                                    </div>
                                </div>
                            </div>
                            <div style={{ background: '#0f172a', borderRadius: '1.5rem', border: '1px solid #334155', padding: '2rem', textAlign: 'center' }}>
                                <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>🛡️</div>
                                <h4 style={{ margin: '0 0 0.5rem 0' }}>Secure Link</h4>
                                <p style={{ fontSize: '0.8rem', color: '#64748b' }}>Your legal queries are processed locally and are not stored in your public profile.</p>
                            </div>
                        </div>
                    </div>
                )}

                {activeTab === 'community' && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
                            <h1 style={{ margin: 0, fontSize: '2rem', fontWeight: '900' }}>Community Hub</h1>
                            <button onClick={() => setShowLostFoundModal(true)} style={{ padding: '0.75rem 1.5rem', background: '#3b82f6', color: 'white', border: 'none', borderRadius: '0.75rem', fontWeight: '700', cursor: 'pointer' }}>+ Post Lost/Found</button>
                        </div>

                        {/* Community Alerts Feed */}
                        <div style={{ background: '#1e293b', padding: '2rem', borderRadius: '1.5rem', border: '1px solid #334155' }}>
                            <h2 style={{ fontSize: '1.3rem', fontWeight: '800', marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>🔔 Neighborhood Alerts</h2>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', maxHeight: '400px', overflowY: 'auto' }}>
                                {communityAlerts.length > 0 ? communityAlerts.slice(0, 10).map((alert, i) => (
                                    <div key={i} style={{ padding: '1rem', background: '#0f172a', borderRadius: '0.75rem', border: '1px solid #334155' }}>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                                            <span style={{ fontSize: '0.75rem', fontWeight: '800', color: '#3b82f6', textTransform: 'uppercase' }}>{alert.type || 'Area Update'}</span>
                                            <span style={{ fontSize: '0.7rem', color: '#64748b' }}>{new Date(alert.createdAt || Date.now()).toLocaleDateString()}</span>
                                        </div>
                                        <div style={{ color: '#e2e8f0', fontSize: '0.9rem' }}>{alert.description || alert.message || 'Community safety update'}</div>
                                        {alert.location && <div style={{ fontSize: '0.75rem', color: '#94a3b8', marginTop: '0.5rem' }}>📍 {alert.location}</div>}
                                    </div>
                                )) : (
                                    <div style={{ textAlign: 'center', padding: '2rem', color: '#64748b' }}>No community alerts yet. Be the first to report!</div>
                                )}
                            </div>
                        </div>

                        {/* Lost & Found Board */}
                        <div style={{ background: '#1e293b', padding: '2rem', borderRadius: '1.5rem', border: '1px solid #334155' }}>
                            <h2 style={{ fontSize: '1.3rem', fontWeight: '800', marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>🔍 Lost & Found</h2>
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '1rem' }}>
                                {lostFoundItems.length > 0 ? lostFoundItems.slice(0, 6).map((item, i) => (
                                    <div key={i} style={{ padding: '1.25rem', background: '#0f172a', borderRadius: '1rem', border: `1px solid ${item.type === 'Lost' ? '#ef444444' : '#10b98144'}` }}>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', marginBottom: '0.75rem' }}>
                                            <span style={{ padding: '0.25rem 0.75rem', borderRadius: '1rem', fontSize: '0.7rem', fontWeight: '800', background: item.type === 'Lost' ? 'rgba(239, 68, 68, 0.2)' : 'rgba(16, 185, 129, 0.2)', color: item.type === 'Lost' ? '#ef4444' : '#10b981' }}>{item.type}</span>
                                            <span style={{ fontSize: '0.7rem', color: '#64748b' }}>{new Date(item.createdAt || Date.now()).toLocaleDateString()}</span>
                                        </div>
                                        <div style={{ fontWeight: '700', color: '#f8fafc', marginBottom: '0.5rem' }}>{item.item}</div>
                                        <div style={{ fontSize: '0.85rem', color: '#94a3b8', marginBottom: '0.5rem' }}>{item.description}</div>
                                        <div style={{ fontSize: '0.75rem', color: '#64748b' }}>📍 {item.location}</div>
                                        {item.contact && <div style={{ fontSize: '0.75rem', color: '#3b82f6', marginTop: '0.5rem' }}>📞 Contact: {item.contact}</div>}
                                    </div>
                                )) : (
                                    <div style={{ gridColumn: '1 / -1', textAlign: 'center', padding: '2rem', color: '#64748b' }}>No lost & found items posted yet.</div>
                                )}
                            </div>
                        </div>

                        {/* Public Announcements */}
                        <div style={{ background: '#1e293b', padding: '2rem', borderRadius: '1.5rem', border: '1px solid #334155' }}>
                            <h2 style={{ fontSize: '1.3rem', fontWeight: '800', marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>📢 Public Announcements</h2>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                                {publicAnnouncements.length > 0 ? publicAnnouncements.slice(0, 5).map((ann, i) => (
                                    <div key={i} style={{ padding: '1.25rem', background: 'rgba(59, 130, 246, 0.08)', borderRadius: '0.75rem', border: '1px solid #3b82f644' }}>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                                            <span style={{ fontSize: '0.75rem', fontWeight: '800', color: '#3b82f6', textTransform: 'uppercase' }}>Official Notice</span>
                                            <span style={{ fontSize: '0.7rem', color: '#64748b' }}>{new Date(ann.date || Date.now()).toLocaleDateString()}</span>
                                        </div>
                                        <div style={{ fontWeight: '700', color: '#f8fafc', marginBottom: '0.5rem' }}>{ann.title || 'Public Safety Notice'}</div>
                                        <div style={{ fontSize: '0.9rem', color: '#e2e8f0', lineHeight: '1.6' }}>{ann.message || ann.content}</div>
                                    </div>
                                )) : (
                                    <div style={{ padding: '2rem', textAlign: 'center', color: '#64748b' }}>
                                        <div style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>📋</div>
                                        <div>No official announcements at this time.</div>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                )}

                {activeTab === 'safety' && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
                        <h1 style={{ margin: 0, fontSize: '2rem', fontWeight: '900' }}>Safety & Prevention</h1>

                        {/* Safety Check-in */}
                        <div style={{ background: '#1e293b', padding: '2rem', borderRadius: '1.5rem', border: '1px solid #334155' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
                                <h2 style={{ fontSize: '1.3rem', fontWeight: '800', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>✅ Safety Check-in</h2>
                                <button onClick={() => setShowCheckInModal(true)} style={{ padding: '0.75rem 1.5rem', background: '#10b981', color: 'white', border: 'none', borderRadius: '0.75rem', fontWeight: '700', cursor: 'pointer' }}>Check In</button>
                            </div>
                            <p style={{ color: '#94a3b8', fontSize: '0.9rem', lineHeight: '1.6' }}>Let your trusted contacts know you're safe. Useful when traveling alone or during emergencies.</p>
                        </div>

                        {/* Safety Tips */}
                        <div style={{ background: '#1e293b', padding: '2rem', borderRadius: '1.5rem', border: '1px solid #334155' }}>
                            <h2 style={{ fontSize: '1.3rem', fontWeight: '800', marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>💡 Crime Prevention Tips</h2>
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '1rem' }}>
                                {[
                                    { icon: '🚗', title: 'Vehicle Safety', tip: 'Always lock your vehicle, even for short stops. Keep valuables in the trunk, not visible.' },
                                    { icon: '🏠', title: 'Home Security', tip: 'Install motion-sensor lights, keep doors locked, and don\'t share your schedule on social media.' },
                                    { icon: '👛', title: 'Personal Safety', tip: 'Stay aware of your surroundings, avoid isolated areas at night, and trust your instincts.' },
                                    { icon: '📱', title: 'Digital Safety', tip: 'Never share OTPs, verify caller identity, and use strong passwords for financial accounts.' },
                                    { icon: '🚶', title: 'Walking Safety', tip: 'Walk in well-lit areas, stay on main roads, and let someone know your route and ETA.' },
                                    { icon: '🚌', title: 'Public Transport', tip: 'Keep bags close, be aware of pickpockets, and sit near the driver or in crowded areas.' }
                                ].map((tip, i) => (
                                    <div key={i} style={{ padding: '1.25rem', background: '#0f172a', borderRadius: '1rem', border: '1px solid #334155' }}>
                                        <div style={{ fontSize: '1.5rem', marginBottom: '0.5rem' }}>{tip.icon}</div>
                                        <div style={{ fontWeight: '700', color: '#f8fafc', marginBottom: '0.5rem' }}>{tip.title}</div>
                                        <div style={{ fontSize: '0.85rem', color: '#94a3b8', lineHeight: '1.5' }}>{tip.tip}</div>
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* Police Station Directory */}
                        <div style={{ background: '#1e293b', padding: '2rem', borderRadius: '1.5rem', border: '1px solid #334155' }}>
                            <h2 style={{ fontSize: '1.3rem', fontWeight: '800', marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>🚔 Nearby Police Stations</h2>
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1rem' }}>
                                {[
                                    { name: `${areaFilter === 'All Maharashtra' ? (user?.district || 'Mumbai') : areaFilter} Central Station`, phone: '100', distance: '2.3 km', hours: '24/7' },
                                    { name: `${areaFilter === 'All Maharashtra' ? (user?.district || 'Mumbai') : areaFilter} North Station`, phone: '100', distance: '4.1 km', hours: '24/7' },
                                    { name: 'Traffic Police HQ', phone: '103', distance: '5.7 km', hours: '24/7' }
                                ].map((station, i) => (
                                    <div key={i} style={{ padding: '1.5rem', background: '#0f172a', borderRadius: '1rem', border: '1px solid #334155' }}>
                                        <div style={{ fontWeight: '800', color: '#f8fafc', marginBottom: '0.75rem', fontSize: '1rem' }}>{station.name}</div>
                                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', fontSize: '0.85rem' }}>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#94a3b8' }}>
                                                <span>📞</span> <span>{station.phone}</span>
                                            </div>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#94a3b8' }}>
                                                <span>📍</span> <span>{station.distance} away</span>
                                            </div>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#94a3b8' }}>
                                                <span>🕐</span> <span>{station.hours}</span>
                                            </div>
                                        </div>
                                        <button style={{ marginTop: '1rem', width: '100%', padding: '0.5rem', background: '#3b82f6', color: 'white', border: 'none', borderRadius: '0.5rem', fontWeight: '700', cursor: 'pointer', fontSize: '0.85rem' }} onClick={() => window.open(`tel:${station.phone}`)}>Call Now</button>
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* Emergency Contacts Quick Dial */}
                        <div style={{ background: '#1e293b', padding: '2rem', borderRadius: '1.5rem', border: '1px solid #334155' }}>
                            <h2 style={{ fontSize: '1.3rem', fontWeight: '800', marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>📞 Emergency Contacts</h2>
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '1rem' }}>
                                {[
                                    { name: 'Police', number: '100', color: '#3b82f6' },
                                    { name: 'Ambulance', number: '108', color: '#ef4444' },
                                    { name: 'Fire', number: '101', color: '#f59e0b' },
                                    { name: 'Women Helpline', number: '1091', color: '#ec4899' },
                                    { name: 'Child Helpline', number: '1098', color: '#10b981' },
                                    { name: 'Disaster', number: '1077', color: '#8b5cf6' }
                                ].map((contact, i) => (
                                    <button key={i} onClick={() => window.open(`tel:${contact.number}`)} style={{ padding: '1.5rem', background: '#0f172a', borderRadius: '1rem', border: `2px solid ${contact.color}44`, cursor: 'pointer', transition: 'all 0.2s' }} onMouseEnter={(e) => e.currentTarget.style.background = `${contact.color}22`} onMouseLeave={(e) => e.currentTarget.style.background = '#0f172a'}>
                                        <div style={{ fontSize: '1.5rem', marginBottom: '0.5rem' }}>{contact.name === 'Police' ? '🚔' : contact.name === 'Ambulance' ? '🚑' : contact.name === 'Fire' ? '🚒' : contact.name === 'Women Helpline' ? '👩' : contact.name === 'Child Helpline' ? '👶' : '⚠️'}</div>
                                        <div style={{ fontWeight: '800', color: '#f8fafc', marginBottom: '0.25rem' }}>{contact.name}</div>
                                        <div style={{ fontSize: '1.2rem', fontWeight: '900', color: contact.color }}>{contact.number}</div>
                                    </button>
                                ))}
                            </div>
                        </div>
                    </div>
                )}

                {activeTab === 'sos' && (
                    <div style={{ textAlign: 'center', padding: '4rem 1rem' }}>
                        <div style={{
                            width: '200px',
                            height: '200px',
                            background: '#ef4444',
                            borderRadius: '50%',
                            margin: '0 auto 2rem',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontSize: '4rem',
                            boxShadow: '0 0 50px rgba(239, 68, 68, 0.4)',
                            cursor: 'pointer',
                            border: '10px solid rgba(255,255,255,0.2)',
                            transition: 'transform 0.2s'
                        }} onClick={() => alert("EMERGENCY BROADCAST INITIATED. YOUR GPS COORDINATES SENT TO HQ.")} onMouseEnter={(e) => e.currentTarget.style.transform = 'scale(1.1)'} onMouseLeave={(e) => e.currentTarget.style.transform = 'scale(1)'}>
                            🚨
                        </div>
                        <h1 style={{ fontSize: '2.5rem', fontWeight: '900', color: '#f8fafc' }}>EMERGENCY SOS</h1>
                        <p style={{ color: '#94a3b8', maxWidth: '500px', margin: '1rem auto' }}>Press the button above to alert the nearest 3 Patrol Units of your current location for immediate assistance.</p>
                        <div style={{ marginTop: '2rem', padding: '1.5rem', background: '#1e293b', borderRadius: '1rem', border: '1px solid #334155', maxWidth: '600px', margin: '2rem auto 0' }}>
                            <div style={{ fontSize: '0.85rem', color: '#94a3b8', lineHeight: '1.6' }}>
                                <strong style={{ color: '#f8fafc' }}>What happens:</strong> Your GPS location is immediately sent to the nearest police control room. Patrol units will be dispatched to your location within minutes.
                            </div>
                        </div>
                    </div>
                )}
            </main>

            {/* Floating Chat Icon */}
            <div style={styles.botIcon} onClick={() => setActiveTab('legal')}>💬</div>

            {/* Report Incident Modal */}
            {showReportModal && (
                <div style={styles.modal}>
                    <div style={styles.modalContent}>
                        {digitalReceipt ? (
                            <div style={{ textAlign: 'center', padding: '2rem' }}>
                                <div style={{ fontSize: '4rem', marginBottom: '1rem' }}>✅</div>
                                <h2 style={{ color: '#10b981' }}>Complaint Registered</h2>
                                <div style={styles.receipt}>
                                    <div style={{ fontSize: '0.8rem', fontWeight: '700', opacity: 0.7 }}>DIGITAL RECEIPT ID</div>
                                    <div style={{ fontSize: '1.5rem', fontWeight: '900', letterSpacing: '2px' }}>{digitalReceipt}</div>
                                    <div style={{ marginTop: '1rem', fontSize: '0.8rem' }}>A unique tracking ID has been generated. Use this for legal reference.</div>
                                </div>
                                <p style={{ fontSize: '0.8rem', color: '#94a3b8', marginTop: '1.5rem' }}>Redirecting to dashboard...</p>
                            </div>
                        ) : (
                            <>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
                                    <h2 style={{ margin: 0 }}>Digital Incident Report</h2>
                                    <button onClick={() => setShowReportModal(false)} style={{ background: 'transparent', border: 'none', color: '#94a3b8', fontSize: '1.5rem', cursor: 'pointer' }}>×</button>
                                </div>
                                <form onSubmit={handleReportSubmit} style={{ display: 'grid', gap: '1.5rem' }}>
                                    <div>
                                        <label style={{ fontSize: '0.85rem', color: '#94a3b8', display: 'block', marginBottom: '0.5rem' }}>Crime Category</label>
                                        <select style={styles.input} onChange={(e) => setNewComplaint({ ...newComplaint, type: e.target.value })} required>
                                            <option value="">Select Category</option>
                                            <option value="Violent Crime">Violent Crime (Assault, Robbery)</option>
                                            <option value="Theft">Theft / Burglary</option>
                                            <option value="Cyber Crime">Cyber Crime</option>
                                            <option value="Emergency Support">Medical / Fire Emergency</option>
                                            <option value="Harassment">Public Harassment</option>
                                        </select>
                                    </div>
                                    <div>
                                        <label style={{ fontSize: '0.85rem', color: '#94a3b8', display: 'block', marginBottom: '0.5rem' }}>Time of Incident</label>
                                        <input type="datetime-local" style={styles.input} onChange={(e) => setNewComplaint({ ...newComplaint, time: e.target.value })} required />
                                    </div>
                                    <div>
                                        <label style={{ fontSize: '0.85rem', color: '#94a3b8', display: 'block', marginBottom: '0.5rem' }}>Brief Description</label>
                                        <textarea style={{ ...styles.input, height: '100px' }} placeholder="Describe the event in detail..." onChange={(e) => setNewComplaint({ ...newComplaint, description: e.target.value })} required />
                                    </div>

                                    <div>
                                        <label style={{ fontSize: '0.85rem', color: '#94a3b8', display: 'block', marginBottom: '0.5rem' }}>Upload Evidence (Mandatory)</label>
                                        <div style={styles.uploadBtn} onClick={() => setNewComplaint({ ...newComplaint, evidenceFile: 'demo_file.jpg' })}>
                                            {newComplaint.evidenceFile ? '✅ Evidence Attached (demo_file.jpg)' : '📁 Drag photos/videos here or click to select'}
                                        </div>
                                    </div>

                                    <button type="submit" style={{ ...styles.reportBtn, width: '100%', justifyContent: 'center', marginTop: '1rem', height: '50px' }}>
                                        Submit & Get Digital Receipt
                                    </button>
                                </form>
                            </>
                        )}
                    </div>
                </div>
            )}
            {/* Lost & Found Modal */}
            {showLostFoundModal && (
                <div style={styles.modal}>
                    <div style={{ ...styles.modalContent, maxWidth: '500px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
                            <h2 style={{ margin: 0 }}>Post Lost & Found Item</h2>
                            <button onClick={() => { setShowLostFoundModal(false); setNewLostFound({ type: 'Lost', item: '', description: '', location: '', contact: '' }); }} style={{ background: 'transparent', border: 'none', color: '#94a3b8', fontSize: '1.5rem', cursor: 'pointer' }}>×</button>
                        </div>
                        <form onSubmit={(e) => { e.preventDefault(); setLostFoundItems([...lostFoundItems, { ...newLostFound, createdAt: new Date().toISOString(), id: Date.now() }]); setShowLostFoundModal(false); setNewLostFound({ type: 'Lost', item: '', description: '', location: '', contact: '' }); alert('Item posted successfully!'); }} style={{ display: 'grid', gap: '1.5rem' }}>
                            <div>
                                <label style={{ fontSize: '0.85rem', color: '#94a3b8', display: 'block', marginBottom: '0.5rem' }}>Type</label>
                                <select style={styles.input} value={newLostFound.type} onChange={(e) => setNewLostFound({ ...newLostFound, type: e.target.value })}>
                                    <option value="Lost">Lost</option>
                                    <option value="Found">Found</option>
                                </select>
                            </div>
                            <div>
                                <label style={{ fontSize: '0.85rem', color: '#94a3b8', display: 'block', marginBottom: '0.5rem' }}>Item Name</label>
                                <input style={styles.input} placeholder="e.g. Wallet, Keys, Phone" value={newLostFound.item} onChange={(e) => setNewLostFound({ ...newLostFound, item: e.target.value })} required />
                            </div>
                            <div>
                                <label style={{ fontSize: '0.85rem', color: '#94a3b8', display: 'block', marginBottom: '0.5rem' }}>Description</label>
                                <textarea style={{ ...styles.input, height: '80px' }} placeholder="Describe the item..." value={newLostFound.description} onChange={(e) => setNewLostFound({ ...newLostFound, description: e.target.value })} required />
                            </div>
                            <div>
                                <label style={{ fontSize: '0.85rem', color: '#94a3b8', display: 'block', marginBottom: '0.5rem' }}>Location</label>
                                <input style={styles.input} placeholder="Where was it lost/found?" value={newLostFound.location} onChange={(e) => setNewLostFound({ ...newLostFound, location: e.target.value })} required />
                            </div>
                            <div>
                                <label style={{ fontSize: '0.85rem', color: '#94a3b8', display: 'block', marginBottom: '0.5rem' }}>Contact (Optional)</label>
                                <input style={styles.input} placeholder="Phone number" value={newLostFound.contact} onChange={(e) => setNewLostFound({ ...newLostFound, contact: e.target.value })} />
                            </div>
                            <button type="submit" style={{ ...styles.reportBtn, background: '#3b82f6', width: '100%', justifyContent: 'center' }}>Post Item</button>
                        </form>
                    </div>
                </div>
            )}

            {/* Safety Check-in Modal */}
            {showCheckInModal && (
                <div style={styles.modal}>
                    <div style={{ ...styles.modalContent, maxWidth: '500px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
                            <h2 style={{ margin: 0, color: '#10b981' }}>Safety Check-in</h2>
                            <button onClick={() => { setShowCheckInModal(false); setSafetyCheckIn({ message: '', notifyContacts: [] }); }} style={{ background: 'transparent', border: 'none', color: '#94a3b8', fontSize: '1.5rem', cursor: 'pointer' }}>×</button>
                        </div>
                        <p style={{ color: '#94a3b8', fontSize: '0.9rem', marginBottom: '1.5rem' }}>Let your contacts know you're safe. Your location will be shared with them.</p>
                        <form onSubmit={(e) => { e.preventDefault(); alert(`Safety check-in sent! Your location has been shared with trusted contacts.`); setShowCheckInModal(false); setSafetyCheckIn({ message: '', notifyContacts: [] }); }} style={{ display: 'grid', gap: '1.5rem' }}>
                            <div>
                                <label style={{ fontSize: '0.85rem', color: '#94a3b8', display: 'block', marginBottom: '0.5rem' }}>Message (Optional)</label>
                                <textarea style={{ ...styles.input, height: '100px' }} placeholder="e.g. Reached home safely, or On my way..." value={safetyCheckIn.message} onChange={(e) => setSafetyCheckIn({ ...safetyCheckIn, message: e.target.value })} />
                            </div>
                            <button type="submit" style={{ ...styles.reportBtn, background: '#10b981', width: '100%', justifyContent: 'center' }}>✓ Check In</button>
                        </form>
                    </div>
                </div>
            )}

            {/* Area Concern Modal */}
            {showAreaConcernModal && (
                <div style={styles.modal}>
                    <div style={{ ...styles.modalContent, maxWidth: '500px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
                            <h2 style={{ margin: 0, color: '#f59e0b' }}>Report Area Concern</h2>
                            <button onClick={() => setShowAreaConcernModal(false)} style={{ background: 'transparent', border: 'none', color: '#94a3b8', fontSize: '1.5rem', cursor: 'pointer' }}>×</button>
                        </div>
                        <p style={{ color: '#94a3b8', fontSize: '0.85rem', marginBottom: '1.5rem' }}>Help police identify safe/unsafe zones (e.g. broken street lights, blind spots).</p>
                        <form onSubmit={handleAreaConcernSubmit} style={{ display: 'grid', gap: '1.5rem' }}>
                            <div>
                                <label style={{ fontSize: '0.85rem', color: '#94a3b8', display: 'block', marginBottom: '0.5rem' }}>Concern Type</label>
                                <select style={styles.input} value={newAreaConcern.type} onChange={(e) => setNewAreaConcern({ ...newAreaConcern, type: e.target.value })}>
                                    <option>Poor Lighting</option>
                                    <option>Frequent Harassment Spot</option>
                                    <option>No CCTV Coverage</option>
                                    <option>Abandoned Property</option>
                                    <option>Drug Activity Suspected</option>
                                </select>
                            </div>
                            <div>
                                <label style={{ fontSize: '0.85rem', color: '#94a3b8', display: 'block', marginBottom: '0.5rem' }}>Nearby Landmark</label>
                                <input style={styles.input} placeholder="e.g. Near Metro Pillar 45" value={newAreaConcern.location} onChange={(e) => setNewAreaConcern({ ...newAreaConcern, location: e.target.value })} required />
                            </div>
                            <textarea style={{ ...styles.input, height: '80px' }} placeholder="Additional details..." value={newAreaConcern.description} onChange={(e) => setNewAreaConcern({ ...newAreaConcern, description: e.target.value })} />
                            <button type="submit" style={{ ...styles.reportBtn, background: '#f59e0b', color: '#020617', width: '100%', justifyContent: 'center' }}>
                                Register Concern Spot
                            </button>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default CitizenDashboard;
