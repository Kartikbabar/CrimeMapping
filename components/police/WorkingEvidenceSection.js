'use client';
import React, { useState } from 'react';
import { FileService } from '../../lib/supabase';

/**
 * WorkingEvidenceSection handles the addition of formal case updates and 
 * supplemental evidence attachments within the Police FIR Management system.
 */
const WorkingEvidenceSection = ({ selectedFIR, onUpdateFIR }) => {
  const [newUpdate, setNewUpdate] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [evidenceFile, setEvidenceFile] = useState(null);
  const [uploadProgress, setUploadProgress] = useState(0);

  const handleAddUpdate = async (e) => {
    e.preventDefault();
    if (!newUpdate.trim() && !evidenceFile) return;

    setIsUploading(true);
    try {
      let evidenceUrl = selectedFIR.evidenceUrl;
      let evidenceName = selectedFIR.evidenceName;
      let evidenceType = selectedFIR.evidenceType;

      // If a new file is provided, upload it and update the primary case evidence pointer
      if (evidenceFile) {
        const path = `firs/updates/${selectedFIR.id}/${Date.now()}`;
        const result = await FileService.uploadFile(evidenceFile, path, (p) => setUploadProgress(p));
        evidenceUrl = result.url;
        evidenceName = evidenceFile.name;
        evidenceType = evidenceFile.type;
      }

      const updateObj = {
        id: Date.now(),
        description: newUpdate || "Added new evidence attachment.",
        date: new Date().toISOString(),
        type: 'Officer Update',
        officer: 'Assigned Personnel'
      };

      const updatedFIR = {
        ...selectedFIR,
        evidenceUrl,
        evidenceName,
        evidenceType,
        updates: [...(selectedFIR.updates || []), updateObj]
      };

      // Propagation of update to parent state and Firebase
      await onUpdateFIR(updatedFIR);
      
      // Reset local form state
      setNewUpdate('');
      setEvidenceFile(null);
      setUploadProgress(0);
    } catch (err) {
      console.error("[WorkingEvidenceSection] Error appending update:", err);
      alert("Failed to append case update: " + (err.message || "Network error"));
    } finally {
      setIsUploading(false);
    }
  };

  const styles = {
    card: { 
      background: 'rgba(15, 23, 42, 0.4)', 
      borderRadius: '1.5rem', 
      border: '1px solid #1e293b', 
      padding: '1.5rem', 
      height: '100%', 
      display: 'flex', 
      flexDirection: 'column',
      backdropFilter: 'blur(10px)'
    },
    label: { 
      fontSize: '0.65rem', 
      fontWeight: '900', 
      color: '#64748b', 
      textTransform: 'uppercase', 
      letterSpacing: '1px', 
      marginBottom: '1rem' 
    },
    input: { 
      width: '100%', 
      background: '#020617', 
      border: '1px solid #1e293b', 
      borderRadius: '0.75rem', 
      padding: '0.75rem', 
      color: 'white', 
      fontSize: '0.85rem', 
      marginBottom: '1rem', 
      resize: 'none',
      fontFamily: 'inherit',
      transition: 'border-color 0.2s'
    },
    uploadArea: { 
      border: '1px dashed #334155', 
      borderRadius: '0.75rem', 
      padding: '1rem', 
      textAlign: 'center', 
      cursor: 'pointer', 
      marginBottom: '1rem', 
      position: 'relative', 
      overflow: 'hidden',
      transition: 'all 0.2s'
    },
    submitBtn: { 
      width: '100%', 
      padding: '0.75rem', 
      background: '#3b82f6', 
      color: 'white', 
      border: 'none', 
      borderRadius: '0.75rem', 
      fontWeight: '800', 
      cursor: 'pointer', 
      boxShadow: '0 4px 12px rgba(59, 130, 246, 0.3)',
      transition: 'transform 0.1s, background 0.2s'
    }
  };

  if (!selectedFIR) return null;

  return (
    <div style={styles.card}>
      <div style={styles.label}>Case Dossier Modification</div>
      
      <form onSubmit={handleAddUpdate}>
        <textarea 
          style={{ ...styles.input, height: '100px' }} 
          placeholder="Record a formal situational update or protocol note for this file..." 
          value={newUpdate}
          onChange={(e) => setNewUpdate(e.target.value)}
          required={!evidenceFile}
        />
        
        <div 
          style={styles.uploadArea} 
          onClick={() => document.getElementById('updateEvidenceInput').click()}
        >
          <input 
            id="updateEvidenceInput" 
            type="file" 
            style={{ display: 'none' }} 
            onChange={(e) => setEvidenceFile(e.target.files[0])}
          />
          {evidenceFile ? (
            <div style={{ color: '#3b82f6', fontSize: '0.85rem', fontWeight: '700' }}>
              ✓ {evidenceFile.name.length > 25 ? evidenceFile.name.substring(0, 22) + '...' : evidenceFile.name}
            </div>
          ) : (
            <div style={{ color: '#94a3b8', fontSize: '0.75rem' }}>
              <span style={{ display: 'block', fontSize: '1.2rem', marginBottom: '0.25rem' }}>📎</span>
              SUPPLEMENTAL PROOF ATTACHMENT
            </div>
          )}
          {isUploading && (
            <div style={{ 
              position: 'absolute', 
              bottom: 0, 
              left: 0, 
              height: '3px', 
              background: '#3b82f6', 
              width: `${uploadProgress}%`,
              transition: 'width 0.2s'
            }} />
          )}
        </div>

        <button 
          type="submit" 
          disabled={isUploading} 
          style={styles.submitBtn}
        >
          {isUploading ? 'Securing Update...' : 'Commit Update to Dossier'}
        </button>
      </form>
    </div>
  );
};

export default WorkingEvidenceSection;
