// components/citizen/CitizenDashboard.js
'use client';
import { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { ComplaintService, CommunityAlertService, LostFoundService, AnnouncementService, MAHARASHTRA_DISTRICTS } from '@/lib/firebase';
import { FileService } from '@/lib/supabase';

function haversineDistance(lat1, lng1, lat2, lng2) {
    const R = 6371; // km
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLng = (lng2 - lng1) * Math.PI / 180;
    const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) + Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
}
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
    const citizenDistrict = user?.district || 'Mumbai';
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
    const [newLostFound, setNewLostFound] = useState({ type: 'Lost', item: '', description: '', location: '', contact: '', itemFile: null });
    const [lostFoundSearch, setLostFoundSearch] = useState('');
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
    const [isUploading, setIsUploading] = useState(false);
    const [uploadProgress, setUploadProgress] = useState(0);
    const [complaintStatusFilter, setComplaintStatusFilter] = useState('all'); // all | open | resolved
    const [lostFoundView, setLostFoundView] = useState('all'); // all | mine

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
            const unsubCrimes = ComplaintService.subscribeToLocalCrime(citizenDistrict, (data) => {
                setNearbyCrimes(data);
            });
            const unsubAlerts = CommunityAlertService.subscribeToDistrictReports(citizenDistrict, (data) => {
                setCommunityAlerts(data);
            });
            const unsubLostFound = LostFoundService.subscribeToDistrictLostFound(citizenDistrict, (data) => {
                setLostFoundItems(data);
            });
            const unsubAnnouncements = AnnouncementService.subscribeToDistrictAnnouncements(citizenDistrict, (data) => {
                setPublicAnnouncements(data);
            });

            return () => {
                [unsubComplaints, unsubCrimes, unsubAlerts, unsubLostFound, unsubAnnouncements].forEach(fn => { if (typeof fn === 'function') fn(); });
            };
        }
    }, [user, citizenDistrict]);

    const handleLogout = async () => {
        const result = await logout();
        if (result.success) router.push('/auth');
    };

    const handleReportSubmit = async (e) => {
        e.preventDefault();
        if (!user) {
            alert('Authentication session not ready. Please wait a moment or sign in again.');
            return;
        }

        const isAreaConcern = newComplaint.type === 'Area Concern';

        if (!newComplaint.evidenceFile) { 
            const confirmNoEvidence = window.confirm('No digital evidence attached. Proceed anyway?');
            if (!confirmNoEvidence) return;
        }

        setIsUploading(true);
        setUploadProgress(0);

        try {
            const receiptId = 'RCPT-' + Math.random().toString(36).substr(2, 9).toUpperCase();
            let evidenceUrl = null;
            let evidenceName = null;
            let evidenceType = null;

            if (newComplaint.evidenceFile) {
                try {
                    const uploadResult = await FileService.uploadFile(
                        newComplaint.evidenceFile,
                        `complaints/${user?.uid || 'anonymous'}/${Date.now()}`,
                        (progress) => setUploadProgress(progress)
                    );
                    
                    if (!uploadResult?.url) {
                        throw new Error("Failed to secure digital evidence in cloud storage.");
                    }
                    
                    evidenceUrl = uploadResult.url;
                    evidenceName = newComplaint.evidenceFile.name;
                    evidenceType = newComplaint.evidenceFile.type;
                } catch (uploadError) {
                    console.error("Evidence upload failed:", uploadError);
                    const errMsg = uploadError?.message || JSON.stringify(uploadError);
                    const continueAnyway = window.confirm(`Upload failed: ${errMsg}\n\nDo you want to submit the complaint WITHOUT the evidence attachment?`);
                    if (!continueAnyway) {
                        setIsUploading(false);
                        return;
                    }
                    // Continue without evidence
                }
            }

            await ComplaintService.createComplaint({
                category: isAreaConcern ? 'Area Concern' : 'Criminal Incident',
                type: isAreaConcern ? newComplaint.concernType : newComplaint.type,
                description: newComplaint.description,
                location: newComplaint.location,
                landmark: newComplaint.landmark,
                incidentTime: new Date(newComplaint.time || Date.now()),
                citizenId: user?.uid || 'anonymous',
                citizenName: user?.fullName || 'Anonymous Citizen',
                district: areaFilter === 'All Maharashtra' ? (user.district || 'Mumbai') : areaFilter,
                evidenceUrl,
                evidenceName,
                evidenceType,
                status: 'Pending',
                updates: [
                    { status: 'Filed', date: new Date().toISOString(), note: 'Digital report received and receipt generated.' }
                ]
            });

            setDigitalReceipt(receiptId);
            setNewComplaint({ type: '', concernType: 'Poor Lighting', description: '', location: '', landmark: '', time: '', evidenceFile: null });
            setTimeout(() => {
                setShowReportModal(false);
                setDigitalReceipt(null);
                setActiveTab('complaints');
                setIsUploading(false);
            }, 3000);
        } catch (err) {
            console.error(err);
            alert("Error reporting: " + (err.message || "Unknown error"));
            setIsUploading(false);
        }
    };

    const handleSOSBroadcast = async () => {
        if (!user) {
            alert('Authentication session not ready.');
            return;
        }
        if (!window.confirm("BROADCAST EMERGENCY SOS TO ALL POLICE IN YOUR DISTRICT?")) return;
        try {
            await SOSService.broadcastSOS({
                citizenId: user?.uid,
                citizenName: user?.fullName,
                district: user?.district || 'Mumbai',
                location: {
                    lat: location?.lat || 19.0760,
                    lng: location?.lng || 72.8777,
                    landmark: 'Manual SOS Trigger'
                }
            });
            alert("EMERGENCY BROADCAST SENT. NEARBY PATROL UNITS NOTIFIED.");
        } catch (err) {
            alert("SOS Broadcast failed. Please call 100 directly.");
        }
    };

    const renderTicker = (status = 'Pending') => {
        const stages = ['Filed', 'Reviewed', 'FIR Registered', 'Resolved'];
        const currentStatus = (status || 'Pending').toLowerCase();
        
        let currentIdx = 0;
        if (currentStatus === 'reviewed') currentIdx = 1;
        if (currentStatus === 'convertedtofir' || currentStatus === 'investigating') currentIdx = 2;
        if (currentStatus === 'resolved') currentIdx = 3;

        return (
            <div style={{ marginTop: '1.5rem', padding: '1rem', background: 'rgba(255,255,255,0.02)', borderRadius: '1rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.75rem' }}>
                    <span style={{ fontSize: '0.7rem', fontWeight: '800', color: '#64748b' }}>INVESTIGATION PROGRESS</span>
                    <span style={{ fontSize: '0.7rem', fontWeight: '800', color: '#3b82f6' }}>{stages[currentIdx]?.toUpperCase()}</span>
                </div>
                <div style={{ display: 'flex', gap: '4px' }}>
                    {stages.map((stage, idx) => (
                        <div key={stage} style={{ flex: 1, position: 'relative' }}>
                            <div style={{ 
                                height: '4px', 
                                background: idx <= currentIdx ? '#3b82f6' : '#334155', 
                                borderRadius: '2px',
                                boxShadow: idx === currentIdx ? '0 0 10px #3b82f6' : 'none'
                            }} />
                            <div style={{ 
                                fontSize: '0.55rem', 
                                color: idx <= currentIdx ? '#93c5fd' : '#475569', 
                                fontWeight: '800', 
                                textAlign: 'center',
                                marginTop: '4px'
                            }}>{stage.toUpperCase()}</div>
                        </div>
                    ))}
                </div>
            </div>
        );
    };

    const getStatusColor = (status = 'Pending') => {
        const s = (status || 'Pending').toLowerCase();
        if (s === 'pending') return { bg: 'rgba(245, 158, 11, 0.1)', fg: '#f59e0b' };
        if (s === 'reviewed') return { bg: 'rgba(59, 130, 246, 0.1)', fg: '#3b82f6' };
        if (s === 'convertedtofir' || s === 'investigating') return { bg: 'rgba(139, 92, 246, 0.1)', fg: '#8b5cf6' };
        if (s === 'resolved') return { bg: 'rgba(34, 197, 94, 0.1)', fg: '#22c55e' };
        return { bg: 'rgba(148, 163, 184, 0.1)', fg: '#94a3b8' };
    };

    if (loading || !user) {
        return (
            <div style={{ ...styles.container, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <div style={{ textAlign: 'center' }}>
                    <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>🛡️</div>
                    <p style={{ color: '#94a3b8' }}>Establishing Secure Connection...</p>
                </div>
            </div>
        );
    }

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
                                <button style={styles.reportBtn} onClick={() => { setNewComplaint({...newComplaint, type: 'Criminal Incident'}); setShowReportModal(true); }}>
                                    📍 Report Incident / Concern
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
                                userDistrict={areaFilter === 'All Maharashtra' ? citizenDistrict : areaFilter}
                                userLocation={location}
                            />
                        </div>
                    </div>
                )}

                {activeTab === 'complaints' && (
                    <div style={{ display: 'grid', gap: '1.5rem' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
                            <h1 style={{ margin: 0, fontSize: '2rem', fontWeight: '900' }}>CASE INVESTIGATION JOURNEY</h1>
                            <button onClick={() => setShowReportModal(true)} style={{ padding: '0.6rem 1.2rem', background: '#3b82f6', color: 'white', border: 'none', borderRadius: '0.75rem', fontWeight: '800', cursor: 'pointer' }}>+ New Complaint</button>
                            <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                                <button
                                    onClick={() => setComplaintStatusFilter('all')}
                                    style={{
                                        padding: '0.4rem 0.9rem',
                                        borderRadius: '999px',
                                        border: '1px solid #1d4ed8',
                                        background: complaintStatusFilter === 'all' ? '#1d4ed8' : 'transparent',
                                        color: complaintStatusFilter === 'all' ? '#e5f2ff' : '#93c5fd',
                                        fontSize: '0.75rem',
                                        fontWeight: 700,
                                        cursor: 'pointer',
                                        textTransform: 'uppercase'
                                    }}
                                >
                                    All ({complaints.length})
                                </button>
                                <button
                                    onClick={() => setComplaintStatusFilter('open')}
                                    style={{
                                        padding: '0.4rem 0.9rem',
                                        borderRadius: '999px',
                                        border: '1px solid #f59e0b',
                                        background: complaintStatusFilter === 'open' ? '#f59e0b' : 'transparent',
                                        color: complaintStatusFilter === 'open' ? '#0f172a' : '#fed7aa',
                                        fontSize: '0.75rem',
                                        fontWeight: 700,
                                        cursor: 'pointer',
                                        textTransform: 'uppercase'
                                    }}
                                >
                                    Open ({complaints.filter(c => c.status !== 'resolved').length})
                                </button>
                                <button
                                    onClick={() => setComplaintStatusFilter('resolved')}
                                    style={{
                                        padding: '0.4rem 0.9rem',
                                        borderRadius: '999px',
                                        border: '1px solid #22c55e',
                                        background: complaintStatusFilter === 'resolved' ? '#22c55e' : 'transparent',
                                        color: complaintStatusFilter === 'resolved' ? '#022c22' : '#bbf7d0',
                                        fontSize: '0.75rem',
                                        fontWeight: 700,
                                        cursor: 'pointer',
                                        textTransform: 'uppercase'
                                    }}
                                >
                                    Resolved ({complaints.filter(c => c.status === 'resolved').length})
                                </button>
                            </div>
                        </div>
                        {complaints.length === 0 ? (
                            <div style={{ padding: '4rem', textAlign: 'center', background: '#1e293b', borderRadius: '1rem', border: '1px solid #334155' }}>
                                <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>📂</div>
                                <div style={{ color: '#94a3b8' }}>No active complaints found. Use the map to report an incident.</div>
                            </div>
                        ) : (
                            complaints
                                .filter(c => {
                                    if (complaintStatusFilter === 'resolved') return c.status === 'resolved';
                                    if (complaintStatusFilter === 'open') return c.status !== 'resolved';
                                    return true;
                                })
                                .map(c => (
                                    <div key={c.id} style={{ background: '#1e293b', padding: '2rem', borderRadius: '1.5rem', border: '1px solid #334155' }}>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start' }}>
                                            <div>
                                                <div style={{ color: '#3b82f6', fontWeight: '900', fontSize: '0.75rem', marginBottom: '0.5rem', letterSpacing: '1px' }}>VERIFIED RECEIPT: {c.receiptId || c.id.slice(-8).toUpperCase()}</div>
                                                <h3 style={{ fontSize: '1.4rem', fontWeight: '800', margin: '0 0 0.5rem 0', color: '#f8fafc' }}>{c.type || c.category}</h3>
                                                <div style={{ fontSize: '0.9rem', color: '#94a3b8', display: 'flex', flexWrap: 'wrap', gap: '0.5rem', alignItems: 'center' }}>
                                                    <span>📍 {c.location}</span>
                                                    {c.landmark && (
                                                        <>
                                                            <span style={{ color: '#334155' }}>•</span>
                                                            <span style={{ color: '#3b82f6', fontWeight: '600' }}>{c.landmark}</span>
                                                        </>
                                                    )}
                                                    <span style={{ color: '#334155' }}>•</span>
                                                    <span>{new Date(c.createdAt).toLocaleDateString()}</span>
                                                </div>
                                                <p style={{ marginTop: '1rem', fontSize: '0.9rem', color: '#cbd5e1', lineHeight: '1.5' }}>{c.description}</p>
                                            </div>
                                            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '0.75rem' }}>
                                                <div style={{
                                                    padding: '0.6rem 1.2rem',
                                                    borderRadius: '2rem',
                                                    fontSize: '0.75rem',
                                                    fontWeight: '900',
                                                    background: getStatusColor(c.status).bg,
                                                    color: getStatusColor(c.status).fg,
                                                    border: `1px solid ${getStatusColor(c.status).fg}44`,
                                                    textTransform: 'uppercase',
                                                    letterSpacing: '1px'
                                                }}>
                                                    {c.status || 'FILED'}
                                                </div>
                                                <div style={{ display: 'flex', gap: '0.5rem' }}>
                                                    <button
                                                        type="button"
                                                        onClick={() => {
                                                            const receipt = c.receiptId || c.id.slice(-8).toUpperCase();
                                                            navigator.clipboard?.writeText(receipt);
                                                            alert(`Receipt ID ${receipt} copied.`);
                                                        }}
                                                        style={{ padding: '0.4rem 0.8rem', borderRadius: '0.5rem', border: '1px solid #334155', background: '#0f172a', color: '#94a3b8', fontSize: '0.65rem', cursor: 'pointer', fontWeight: '700' }}
                                                    >
                                                        COPY ID
                                                    </button>
                                                </div>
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
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                                    <div style={{ fontSize: '0.85rem', color: '#f1f5f9', background: '#0f172a', padding: '0.75rem', borderRadius: '0.5rem', border: '1px solid #1e293b' }}>
                                        <strong>Zero FIR (Sec 154)</strong>: File at ANY station.
                                    </div>
                                    <div style={{ fontSize: '0.85rem', color: '#f1f5f9', background: '#0f172a', padding: '0.75rem', borderRadius: '0.5rem', border: '1px solid #1e293b' }}>
                                        <strong>Right to Bail</strong>: Mandatory for bailable offenses.
                                    </div>
                                </div>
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
                        <div style={{ background: '#1e293b', padding: '2rem', borderRadius: '1.5rem', border: '1px solid #334155' }}>
                            <h2 style={{ fontSize: '1.3rem', fontWeight: '800', marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>🔔 Neighborhood Alerts</h2>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', maxHeight: '400px', overflowY: 'auto' }}>
                                {communityAlerts.length > 0 ? communityAlerts.slice(0, 10).map((alert, i) => (
                                    <div key={i} style={{ padding: '1rem', background: '#0f172a', borderRadius: '0.75rem', border: '1px solid #334155' }}>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                                            <span style={{ fontSize: '0.75rem', fontWeight: '800', color: '#3b82f6', textTransform: 'uppercase' }}>{alert.type || alert.category || 'Area Update'}</span>
                                            <span style={{ fontSize: '0.7rem', color: '#64748b' }}>{new Date(alert.createdAt || Date.now()).toLocaleDateString()}</span>
                                        </div>
                                        <div style={{ fontWeight: '700', color: '#f8fafc', fontSize: '0.9rem', marginBottom: '0.25rem' }}>📍 {alert.location} {alert.landmark ? `(${alert.landmark})` : ''}</div>
                                        <div style={{ color: '#94a3b8', fontSize: '0.85rem' }}>{alert.description || alert.message || 'Community safety update'}</div>
                                    </div>
                                )) : <div style={{ textAlign: 'center', padding: '2rem', color: '#64748b' }}>No community alerts yet.</div>}
                            </div>
                        </div>

                        <div style={{ background: '#1e293b', padding: '2rem', borderRadius: '1.5rem', border: '1px solid #334155' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', gap: '1rem', flexWrap: 'wrap' }}>
                                <h2 style={{ fontSize: '1.3rem', fontWeight: '800', display: 'flex', alignItems: 'center', gap: '0.5rem', margin: 0 }}>🔍 Lost & Found</h2>
                                <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                                    <button onClick={() => setLostFoundView('all')} style={styles.navBtn(lostFoundView === 'all')}>District Board ({lostFoundItems.length})</button>
                                    <button onClick={() => setLostFoundView('mine')} style={styles.navBtn(lostFoundView === 'mine')}>My Posts</button>
                                </div>
                            </div>
                            <div style={{ marginBottom: '1.5rem' }}>
                                <input style={{ ...styles.input, padding: '0.6rem 1rem' }} placeholder="🔍 Search items..." value={lostFoundSearch} onChange={(e) => setLostFoundSearch(e.target.value)} />
                            </div>
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '1rem' }}>
                                {lostFoundItems.length > 0 ? (
                                    (lostFoundView === 'mine' ? lostFoundItems.filter(item => item.uid === user?.uid) : lostFoundItems)
                                        .filter(item => item.item.toLowerCase().includes(lostFoundSearch.toLowerCase()) || item.description.toLowerCase().includes(lostFoundSearch.toLowerCase()))
                                        .slice(0, 12).map((item, i) => (
                                            <div key={i} style={{ background: '#0f172a', borderRadius: '1rem', border: `1px solid ${item.type === 'Lost' ? '#ef444444' : '#10b98144'}`, overflow: 'hidden' }}>
                                                {item.imageUrl && <img src={item.imageUrl} alt={item.item} style={{ width: '100%', height: '150px', objectFit: 'cover' }} />}
                                                <div style={{ padding: '1.25rem' }}>
                                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
                                                        <span style={{ padding: '0.2rem 0.6rem', borderRadius: '1rem', fontSize: '0.7rem', background: item.type === 'Lost' ? 'rgba(239, 68, 68, 0.2)' : 'rgba(16, 185, 129, 0.2)', color: item.type === 'Lost' ? '#ef4444' : '#10b981' }}>{item.type}</span>
                                                        <span style={{ fontSize: '0.7rem', color: '#64748b' }}>{new Date(item.createdAt).toLocaleDateString()}</span>
                                                    </div>
                                                    <div style={{ fontWeight: '700', color: '#f8fafc', marginBottom: '0.5rem' }}>{item.item}</div>
                                                    <div style={{ fontSize: '0.85rem', color: '#94a3b8', marginBottom: '0.5rem' }}>{item.description}</div>
                                                    <div style={{ fontSize: '0.75rem', color: '#64748b' }}>📍 {item.location}</div>
                                                    {item.contact && <div style={{ marginTop: '0.75rem', fontSize: '0.75rem', color: '#3b82f6' }}>📞 {item.contact}</div>}
                                                </div>
                                            </div>
                                        ))
                                ) : <div style={{ gridColumn: '1 / -1', textAlign: 'center', padding: '2rem' }}>No items found.</div>}
                            </div>
                        </div>
                    </div>
                )}

                {activeTab === 'safety' && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
                        <h1 style={{ margin: 0, fontSize: '2rem', fontWeight: '900' }}>Safety & Prevention</h1>
                        <div style={{ background: '#1e293b', padding: '2rem', borderRadius: '1.5rem', border: '1px solid #334155' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
                                <h2 style={{ fontSize: '1.3rem', fontWeight: '800' }}>✅ Safety Check-in</h2>
                                <button onClick={() => setShowCheckInModal(true)} style={{ padding: '0.75rem 1.5rem', background: '#10b981', color: 'white', border: 'none', borderRadius: '0.75rem', fontWeight: '700', cursor: 'pointer' }}>Check In</button>
                            </div>
                        </div>

                        <div style={{ background: '#1e293b', padding: '2rem', borderRadius: '1.5rem', border: '1px solid #334155' }}>
                            <h2 style={{ fontSize: '1.3rem', fontWeight: '800', marginBottom: '1.5rem' }}>🚔 Nearby Police Stations ({citizenDistrict})</h2>
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1rem' }}>
                                {(() => {
                                    const districtStations = MAHARASHTRA_DISTRICTS[citizenDistrict];
                                    if (!districtStations) return [];
                                    return districtStations.ps.slice(0, 3).map((psName, idx) => ({
                                        name: `${citizenDistrict} ${psName} Station`,
                                        phone: '100',
                                        distance: `${(idx + 1) * 2.1} km`
                                    }));
                                })().map((station, i) => (
                                    <div key={i} style={{ padding: '1.5rem', background: '#0f172a', borderRadius: '1rem', border: '1px solid #334155' }}>
                                        <div style={{ fontWeight: '800', color: '#f8fafc', marginBottom: '0.75rem' }}>{station.name}</div>
                                        <div style={{ color: '#94a3b8', fontSize: '0.85rem' }}>📞 {station.phone} • 📍 {station.distance}</div>
                                        <button style={{ marginTop: '1rem', width: '100%', padding: '0.5rem', background: '#3b82f6', color: 'white', border: 'none', borderRadius: '0.5rem', cursor: 'pointer' }} onClick={() => window.open(`tel:${station.phone}`)}>Call Now</button>
                                    </div>
                                ))}
                            </div>
                        </div>

                        <div style={{ background: '#1e293b', padding: '2rem', borderRadius: '1.5rem', border: '1px solid #334155' }}>
                            <h2 style={{ fontSize: '1.3rem', fontWeight: '800', marginBottom: '1.5rem' }}>📢 Public Announcements</h2>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                                {publicAnnouncements.length > 0 ? publicAnnouncements.slice(0, 5).map((ann, i) => (
                                    <div key={i} style={{ padding: '1.25rem', background: 'rgba(59, 130, 246, 0.08)', borderRadius: '0.75rem', border: '1px solid #3b82f644' }}>
                                        <div style={{ fontWeight: '700', color: '#f8fafc', marginBottom: '0.5rem' }}>{ann.title}</div>
                                        <div style={{ fontSize: '0.9rem', color: '#e2e8f0' }}>{ann.message}</div>
                                    </div>
                                )) : <div style={{ color: '#64748b' }}>No announcements.</div>}
                            </div>
                        </div>
                    </div>
                )}

                {activeTab === 'sos' && (
                    <div style={{ textAlign: 'center', padding: '4rem 1rem' }}>
                        <div style={{ width: '200px', height: '200px', background: '#ef4444', borderRadius: '50%', margin: '0 auto 2rem', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '4rem', boxShadow: '0 0 50px rgba(239, 68, 68, 0.4)', cursor: 'pointer', border: '10px solid rgba(255,255,255,0.2)' }} onClick={handleSOSBroadcast}>🚨</div>
                        <h1 style={{ fontSize: '2.5rem', fontWeight: '900' }}>EMERGENCY SOS</h1>
                        <p style={{ color: '#94a3b8', maxWidth: '500px', margin: '1rem auto' }}>Press the button to broadcast your location to all nearby patrol units and the district control room.</p>
                    </div>
                )}
            </main>

            <div style={styles.botIcon} onClick={() => setActiveTab('legal')}>💬</div>

            {/* Modals */}
            {showReportModal && (
                <div style={styles.modal}>
                    <div style={{ ...styles.modalContent, maxWidth: '550px' }}>
                        {digitalReceipt ? (
                            <div style={{ textAlign: 'center' }}>
                                <div style={{ fontSize: '4rem', marginBottom: '1rem' }}>✅</div>
                                <h1 style={{ color: '#10b981', margin: 0 }}>Report Registered</h1>
                                <p style={{ color: '#94a3b8' }}>Your digital submission has been secured in the district database.</p>
                                <div style={{ ...styles.receipt, background: '#020617', border: '1px solid #10b981' }}>
                                    <div style={{ fontSize: '0.7rem', color: '#64748b', textTransform: 'uppercase' }}>Digital Receipt ID</div>
                                    <div style={{ fontSize: '1.5rem', fontWeight: '900', color: '#10b981' }}>{digitalReceipt}</div>
                                </div>
                            </div>
                        ) : (
                            <>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
                                    <div>
                                        <h2 style={{ margin: 0 }}>Digital Reporting Portal</h2>
                                        <div style={{ fontSize: '0.8rem', color: '#94a3b8' }}>Direct uplink to Maharashtra Police Systems</div>
                                    </div>
                                    <button onClick={() => setShowReportModal(false)} style={{ background: 'transparent', border: 'none', color: '#94a3b8', fontSize: '1.5rem', cursor: 'pointer' }}>×</button>
                                </div>
                                <form onSubmit={handleReportSubmit} style={{ display: 'grid', gap: '1.25rem' }}>
                                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                                            <label style={{ fontSize: '0.7rem', fontWeight: '800', color: '#64748b' }}>REPORT TYPE</label>
                                            <select style={styles.input} value={newComplaint.type} onChange={(e) => setNewComplaint({ ...newComplaint, type: e.target.value })} required>
                                                <option value="Criminal Incident">Criminal Incident</option>
                                                <option value="Area Concern">Community / Area Concern</option>
                                            </select>
                                        </div>
                                        {newComplaint.type === 'Area Concern' ? (
                                            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                                                <label style={{ fontSize: '0.7rem', fontWeight: '800', color: '#64748b' }}>CONCERN CATEGORY</label>
                                                <select style={styles.input} value={newComplaint.concernType} onChange={(e) => setNewComplaint({ ...newComplaint, concernType: e.target.value })}>
                                                    <option>Poor Lighting</option>
                                                    <option>Harassment Spot</option>
                                                    <option>No CCTV</option>
                                                    <option>Abandoned Property</option>
                                                </select>
                                            </div>
                                        ) : (
                                            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                                                <label style={{ fontSize: '0.7rem', fontWeight: '800', color: '#64748b' }}>INCIDENT CATEGORY</label>
                                                <select style={styles.input} onChange={(e) => setNewComplaint({ ...newComplaint, category: e.target.value })} required>
                                                    <option value="">Select Category</option>
                                                    <option value="Theft">Theft / Burglary</option>
                                                    <option value="Harassment">Harassment</option>
                                                    <option value="Cyber Crime">Cyber Crime</option>
                                                    <option value="Other">Other Violation</option>
                                                </select>
                                            </div>
                                        )}
                                    </div>
                                    
                                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                                            <label style={{ fontSize: '0.7rem', fontWeight: '800', color: '#64748b' }}>LOCATION / AREA</label>
                                            <input style={styles.input} placeholder="e.g. Bandra West" value={newComplaint.location} onChange={(e) => setNewComplaint({ ...newComplaint, location: e.target.value })} required />
                                        </div>
                                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                                            <label style={{ fontSize: '0.7rem', fontWeight: '800', color: '#64748b' }}>LANDMARK / SPOT</label>
                                            <input style={styles.input} placeholder="e.g. Near HDFC Bank" value={newComplaint.landmark} onChange={(e) => setNewComplaint({ ...newComplaint, landmark: e.target.value })} required />
                                        </div>
                                    </div>

                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                                        <label style={{ fontSize: '0.7rem', fontWeight: '800', color: '#64748b' }}>SITUATION REPORT (DETAILS)</label>
                                        <textarea style={{ ...styles.input, height: '80px' }} placeholder="Describe what happened..." value={newComplaint.description} onChange={(e) => setNewComplaint({ ...newComplaint, description: e.target.value })} required />
                                    </div>

                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                                        <label style={{ fontSize: '0.7rem', fontWeight: '800', color: '#64748b' }}>DIGITAL EVIDENCE / PROOF</label>
                                        <div style={{ ...styles.uploadBtn, padding: '1rem', borderStyle: 'dashed' }} onClick={() => document.getElementById('comInput').click()}>
                                            <input id="comInput" type="file" style={{ display: 'none' }} accept="image/*,video/*,audio/*" onChange={(e) => setNewComplaint({ ...newComplaint, evidenceFile: e.target.files[0] })} />
                                            {newComplaint.evidenceFile ? `✅ ${newComplaint.evidenceFile.name}` : '📁 Attach Photo/Video Evidence (Recommended)'}
                                        </div>
                                    </div>

                                    <button type="submit" disabled={isUploading} style={{ ...styles.reportBtn, width: '100%', justifyContent: 'center', height: '50px', position: 'relative', overflow: 'hidden' }}>
                                        <div style={{ position: 'absolute', bottom: 0, left: 0, height: '4px', background: '#10b981', width: `${uploadProgress}%`, transition: 'width 0.3s' }} />
                                        {isUploading ? `Securing Data (${Math.round(uploadProgress)}%)...` : 'Submit Official Report'}
                                    </button>
                                </form>
                            </>
                        )}
                    </div>
                </div>
            )}

            {showLostFoundModal && (
                <div style={styles.modal}>
                    <div style={{ ...styles.modalContent, maxWidth: '500px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
                            <h2 style={{ margin: 0 }}>Post Lost & Found</h2>
                            <button onClick={() => setShowLostFoundModal(false)} style={{ background: 'transparent', border: 'none', color: '#94a3b8', fontSize: '1.5rem', cursor: 'pointer' }}>×</button>
                        </div>
                        <form onSubmit={async (e) => {
                            e.preventDefault();
                            setIsUploading(true);
                            try {
                                let imageUrl = '';
                                if (newLostFound.itemFile) {
                                    if (!user) throw new Error('User not found');
                                    const res = await FileService.uploadFile(newLostFound.itemFile, `lost_found/${user?.uid}/${Date.now()}`);
                                    imageUrl = res?.url || '';
                                }
                                await LostFoundService.createLostFound({ ...newLostFound, itemFile: null, imageUrl, district: citizenDistrict, uid: user?.uid, userName: user?.fullName });
                                setShowLostFoundModal(false);
                                setNewLostFound({ type: 'Lost', item: '', description: '', location: '', contact: '', itemFile: null });
                            } catch (err) { 
                                console.error("Lost & Found post failed:", err);
                                alert('Failed to post: ' + (err.message || "Unknown error")); 
                            } finally { 
                                setIsUploading(false); 
                            }
                        }} style={{ display: 'grid', gap: '1rem' }}>
                            <select style={styles.input} value={newLostFound.type} onChange={(e) => setNewLostFound({ ...newLostFound, type: e.target.value })}>
                                <option value="Lost">Lost</option>
                                <option value="Found">Found</option>
                            </select>
                            <input style={styles.input} placeholder="Item Name" value={newLostFound.item} onChange={(e) => setNewLostFound({ ...newLostFound, item: e.target.value })} required />
                            <div style={{ ...styles.input, borderStyle: 'dashed', textAlign: 'center', cursor: 'pointer' }} onClick={() => document.getElementById('lfInput').click()}>
                                <input id="lfInput" type="file" style={{ display: 'none' }} accept="image/*" onChange={(e) => setNewLostFound({ ...newLostFound, itemFile: e.target.files[0] })} />
                                {newLostFound.itemFile ? `✅ ${newLostFound.itemFile.name}` : '📷 Add Image'}
                            </div>
                            <textarea style={{ ...styles.input, height: '60px' }} placeholder="Description" value={newLostFound.description} onChange={(e) => setNewLostFound({ ...newLostFound, description: e.target.value })} required />
                            <input style={styles.input} placeholder="Location" value={newLostFound.location} onChange={(e) => setNewLostFound({ ...newLostFound, location: e.target.value })} required />
                            <input style={styles.input} placeholder="Contact Info" value={newLostFound.contact} onChange={(e) => setNewLostFound({ ...newLostFound, contact: e.target.value })} required />
                            <button type="submit" disabled={isUploading} style={{ ...styles.reportBtn, background: '#3b82f6', width: '100%', justifyContent: 'center' }}>{isUploading ? 'Posting...' : 'Post Item'}</button>
                        </form>
                    </div>
                </div>
            )}

            {showCheckInModal && (
                <div style={styles.modal}>
                    <div style={{ ...styles.modalContent, maxWidth: '500px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
                            <h2 style={{ margin: 0, color: '#10b981' }}>Safety Check-in</h2>
                            <button onClick={() => setShowCheckInModal(false)} style={{ background: 'transparent', border: 'none', color: '#94a3b8', fontSize: '1.5rem', cursor: 'pointer' }}>×</button>
                        </div>
                        <p style={{ color: '#94a3b8', fontSize: '0.9rem' }}>Share your status with trusted contacts.</p>
                        <form onSubmit={(e) => { e.preventDefault(); alert('Check-in sent!'); setShowCheckInModal(false); }} style={{ display: 'grid', gap: '1.5rem' }}>
                            <textarea style={{ ...styles.input, height: '100px' }} placeholder="Message..." value={safetyCheckIn.message} onChange={(e) => setSafetyCheckIn({ ...safetyCheckIn, message: e.target.value })} />
                            <button type="submit" style={{ ...styles.reportBtn, background: '#10b981', width: '100%', justifyContent: 'center' }}>✓ Check In</button>
                        </form>
                    </div>
                </div>
            )}

        </div>
    );
};

export default CitizenDashboard;
