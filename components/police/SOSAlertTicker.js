'use client';
import React, { useState, useEffect } from 'react';
import { SOSService } from '../../lib/firebase';

const SOSAlertTicker = ({ userDistrict }) => {
    const [activeAlerts, setActiveAlerts] = useState([]);

    useEffect(() => {
        if (!userDistrict) return;
        const unsubscribe = SOSService.subscribeToDistrictSOS(userDistrict, (alerts) => {
            setActiveAlerts(alerts);
        });
        return () => unsubscribe();
    }, [userDistrict]);

    if (activeAlerts.length === 0) return null;

    const styles = {
        ticker: {
            background: '#ef4444',
            color: 'white',
            padding: '0.4rem 1rem',
            display: 'flex',
            alignItems: 'center',
            gap: '1rem',
            fontWeight: '800',
            fontSize: '0.85rem',
            animation: 'pulse 2s infinite',
            borderRadius: '4px',
            marginRight: '1rem'
        },
        dot: {
            width: '8px',
            height: '8px',
            background: 'white',
            borderRadius: '50%',
            animation: 'blink 1s infinite'
        },
        resolveBtn: {
            background: 'white',
            color: '#ef4444',
            border: 'none',
            padding: '2px 8px',
            borderRadius: '4px',
            fontSize: '0.7rem',
            cursor: 'pointer',
            fontWeight: '900'
        }
    };

    const handleResolve = async (id) => {
        if (window.confirm("Mark this SOS alert as RESOLVED?")) {
            await SOSService.resolveSOS(id);
        }
    };

    return (
        <div style={{ display: 'flex', gap: '0.5rem', overflow: 'hidden' }}>
            {activeAlerts.map(alert => (
                <div key={alert.id} style={styles.ticker}>
                    <div style={styles.dot} />
                    <span>EMERGENCY SOS: {alert.citizenName} at {alert.location?.landmark || 'Unknown'}</span>
                    <button style={styles.resolveBtn} onClick={() => handleResolve(alert.id)}>RESOLVE</button>
                </div>
            ))}
            <style jsx>{`
                @keyframes pulse {
                    0% { box-shadow: 0 0 0 0 rgba(239, 68, 68, 0.7); }
                    70% { box-shadow: 0 0 0 10px rgba(239, 68, 68, 0); }
                    100% { box-shadow: 0 0 0 0 rgba(239, 68, 68, 0); }
                }
                @keyframes blink {
                    0%, 100% { opacity: 1; }
                    50% { opacity: 0.3; }
                }
            `}</style>
        </div>
    );
};

export default SOSAlertTicker;
