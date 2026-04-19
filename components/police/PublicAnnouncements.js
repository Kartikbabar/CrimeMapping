'use client';
import React, { useState, useEffect } from 'react';
import { AnnouncementService } from '../../lib/firebase';

const PublicAnnouncements = ({ userDistrict, userData }) => {
    const [announcements, setAnnouncements] = useState([]);
    const [isAddModalOpen, setIsAddModalOpen] = useState(false);
    const [loading, setLoading] = useState(true);
    const [newAnnouncement, setNewAnnouncement] = useState({
        title: '',
        message: ''
    });

    useEffect(() => {
        if (!userDistrict) return;
        const unsubscribe = AnnouncementService.subscribeToDistrictAnnouncements(userDistrict, (data) => {
            setAnnouncements(data);
            setLoading(false);
        });
        return () => unsubscribe();
    }, [userDistrict]);

    const handleCreateAnnouncement = async (e) => {
        e.preventDefault();
        try {
            await AnnouncementService.createAnnouncement({
                ...newAnnouncement,
                district: userDistrict,
                policeId: userData.uid || userData.id,
                policeName: userData.fullName,
                createdAt: new Date().toISOString()
            });
            setIsAddModalOpen(false);
            setNewAnnouncement({ title: '', message: '' });
            alert("Public announcement broadcasted successfully.");
        } catch (err) {
            alert("Failed to create announcement.");
        }
    };

    const styles = {
        container: { padding: '2rem', background: '#0d1117', borderRadius: '1.5rem', border: '1px solid #30363d', height: 'calc(100vh - 140px)', display: 'flex', flexDirection: 'column' },
        header: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' },
        title: { fontSize: '1.5rem', fontWeight: '800', color: '#f0f6fc', margin: 0 },
        btn: { padding: '0.6rem 1.2rem', background: '#238636', color: 'white', border: 'none', borderRadius: '6px', fontWeight: '600', cursor: 'pointer' },
        list: { flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '1rem' },
        card: { padding: '1.5rem', background: '#161b22', border: '1px solid #30363d', borderRadius: '12px' },
        cardTitle: { fontSize: '1.1rem', fontWeight: '700', color: '#58a6ff', marginBottom: '0.5rem' },
        cardMeta: { fontSize: '0.75rem', color: '#8b949e', marginBottom: '1rem' },
        cardBody: { fontSize: '0.9rem', color: '#c9d1d9', lineHeight: '1.6' },
        modal: { position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.8)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 },
        modalContent: { background: '#161b22', padding: '2rem', borderRadius: '1rem', width: '500px', border: '1px solid #30363d' },
        input: { width: '100%', padding: '0.75rem', background: '#0d1117', border: '1px solid #30363d', borderRadius: '6px', color: 'white', marginBottom: '1rem' },
        textarea: { width: '100%', padding: '0.75rem', background: '#0d1117', border: '1px solid #30363d', borderRadius: '6px', color: 'white', marginBottom: '1rem', height: '150px', resize: 'none' }
    };

    return (
        <div style={styles.container}>
            <div style={styles.header}>
                <h2 style={styles.title}>Public Outreach & Announcements</h2>
                <button style={styles.btn} onClick={() => setIsAddModalOpen(true)}>+ New Announcement</button>
            </div>

            <div style={styles.list}>
                {announcements.length === 0 ? (
                    <div style={{ textAlign: 'center', padding: '4rem', color: '#8b949e' }}>No announcements broadcasted for {userDistrict} yet.</div>
                ) : (
                    announcements.map((ann) => (
                        <div key={ann.id} style={styles.card}>
                            <div style={styles.cardTitle}>{ann.title}</div>
                            <div style={styles.cardMeta}>
                                Broadcasted by {ann.policeName} on {new Date(ann.createdAt).toLocaleString()}
                            </div>
                            <div style={styles.cardBody}>{ann.message}</div>
                        </div>
                    ))
                )}
            </div>

            {isAddModalOpen && (
                <div style={styles.modal}>
                    <div style={styles.modalContent}>
                        <h3 style={{ marginTop: 0, color: '#f0f6fc' }}>Create Public Announcement</h3>
                        <p style={{ fontSize: '0.8rem', color: '#8b949e', marginBottom: '1.5rem' }}>This message will be visible to all citizens in {userDistrict} district.</p>
                        <form onSubmit={handleCreateAnnouncement}>
                            <input 
                                style={styles.input} 
                                placeholder="Announcement Title (e.g. Traffic Advisory)" 
                                value={newAnnouncement.title}
                                onChange={(e) => setNewAnnouncement({...newAnnouncement, title: e.target.value})}
                                required
                            />
                            <textarea 
                                style={styles.textarea} 
                                placeholder="Detailed message..." 
                                value={newAnnouncement.message}
                                onChange={(e) => setNewAnnouncement({...newAnnouncement, message: e.target.value})}
                                required
                            />
                            <div style={{ display: 'flex', gap: '1rem' }}>
                                <button type="button" onClick={() => setIsAddModalOpen(false)} style={{ ...styles.btn, background: 'transparent', border: '1px solid #30363d' }}>Cancel</button>
                                <button type="submit" style={{ ...styles.btn, flex: 1 }}>Broadcast Now</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default PublicAnnouncements;
