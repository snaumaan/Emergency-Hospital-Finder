// ─── HOSPITAL BEDS & DEPARTMENTS MODULE ──────────────────────────────────────

async function loadBeds() {
  if (!window.HOSPITAL) return;
  const el = document.getElementById('bedsGrid');
  if (!el) return;
  try {
    const d = await api('GET', '/api/auth/hospital/me');
    const beds = (d.hospital && d.hospital.beds) || HOSPITAL.beds || [];
    renderBeds(beds);
  } catch (e) {
    renderBeds(HOSPITAL.beds || []);
  }
}

function renderBeds(beds) {
  const el = document.getElementById('bedsGrid');
  if (!el) return;
  const info = {
    general:   {
      label: 'General Beds',
      color: 'var(--blue)',
      bg: 'rgba(59,130,246,0.12)',
      svg: '<svg class="svg-icon svg-icon-lg" viewBox="0 0 24 24"><path d="M2 4v16"/><path d="M2 8h18a2 2 0 0 1 2 2v10"/><path d="M2 17h20"/><path d="M6 8v9"/></svg>'
    },
    icu:       {
      label: 'ICU Beds',
      color: 'var(--amber)',
      bg: 'rgba(245,158,11,0.12)',
      svg: '<svg class="svg-icon svg-icon-lg" viewBox="0 0 24 24"><path d="M22 12h-4l-3 9L9 3l-3 9H2"/></svg>'
    },
    emergency: {
      label: 'Emergency Beds',
      color: 'var(--red-light)',
      bg: 'rgba(232,25,44,0.12)',
      svg: '<svg class="svg-icon svg-icon-lg" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>'
    }
  };
  el.innerHTML = beds.map(b => {
    const i   = info[b.type] || { label: b.type, color: 'var(--gray)', bg: 'rgba(107,114,128,0.12)', svg: info.general.svg };
    const pct = b.total > 0 ? Math.round((b.available / b.total) * 100) : 0;
    return `<div style="background:var(--card);border:1px solid var(--border);border-radius:12px;padding:24px;">
      <div style="display:flex;align-items:center;gap:12px;margin-bottom:16px;">
        <div class="icon-badge" style="background:${i.bg};color:${i.color};">${i.svg}</div>
        <div>
          <div style="font-family:Syne,sans-serif;font-size:15px;font-weight:600;color:var(--white);">${i.label}</div>
          <div style="font-size:12px;color:rgba(250,247,242,0.4);">${b.available} of ${b.total} available</div>
        </div>
      </div>
      <div style="background:rgba(255,255,255,0.06);border-radius:4px;height:6px;margin-bottom:16px;overflow:hidden;">
        <div style="width:${pct}%;height:100%;background:${i.color};border-radius:4px;transition:width .4s;"></div>
      </div>
      <div style="display:flex;align-items:center;justify-content:space-between;">
        <span style="font-family:Syne,sans-serif;font-size:32px;font-weight:800;color:${i.color};">${b.available}</span>
        <div style="display:flex;gap:8px;">
          <button class="btn-sm" onclick="adjustBed('${b.type}',-1)">−</button>
          <button class="btn-sm red" onclick="adjustBed('${b.type}',1)">+</button>
        </div>
      </div>
    </div>`;
  }).join('');
}

async function adjustBed(bedType, delta) {
  try {
    const d = await api('PUT', '/api/hospitals/beds/update', { bedType, delta });
    if (window.HOSPITAL) {
      window.HOSPITAL.beds = d.beds;
      localStorage.setItem('mq_hosp', JSON.stringify(window.HOSPITAL));
    }
    renderBeds(d.beds);
    loadHospStats();
  } catch (e) {
    alert('Failed to update beds: ' + e.message);
  }
}

// ─── DEPARTMENTS ──────────────────────────────────────────────────────────────
function renderDepartments() {
  const el = document.getElementById('deptGrid');
  if (!el || !window.HOSPITAL) return;
  const depts = HOSPITAL.departments || [];
  if (depts.length === 0) { el.innerHTML = '<div class="empty">No departments yet.</div>'; return; }
  el.innerHTML = depts.map(d => `
    <div style="background:var(--card);border:1px solid var(--border);border-radius:10px;padding:16px;display:flex;align-items:center;justify-content:space-between;">
      <div style="display:flex;align-items:center;gap:12px;">
        <div class="icon-badge" style="background:rgba(232,25,44,0.1);color:var(--red-light);">
          <svg class="svg-icon" viewBox="0 0 24 24"><path d="M12 5v14"/><path d="M5 12h14"/></svg>
        </div>
        <div>
          <div style="font-family:Syne,sans-serif;font-size:14px;font-weight:600;color:var(--white);">${d.name}</div>
          <div style="font-size:12px;color:rgba(250,247,242,0.4);">${d.headDoctor || '—'} · ${d.doctorCount || 0} doctors</div>
        </div>
      </div>
      <button class="btn-sm" onclick="deleteDepartment('${d._id}')" style="color:var(--red-light);border-color:rgba(232,25,44,0.22);">Remove</button>
    </div>`).join('');
}

async function addDepartment() {
  const name        = document.getElementById('newDeptName')?.value.trim();
  const icon        = '';
  const headDoctor  = document.getElementById('newDeptHead')?.value.trim();
  const doctorCount = parseInt(document.getElementById('newDeptCount')?.value) || 1;
  if (!name) return showError('deptError', 'Department name is required.');
  setBusy('addDeptBtn', true);
  try {
    const d = await api('POST', '/api/hospitals/departments/add', { name, icon, headDoctor, doctorCount });
    window.HOSPITAL.departments = d.departments;
    localStorage.setItem('mq_hosp', JSON.stringify(window.HOSPITAL));
    renderDepartments();
    ['newDeptName','newDeptIcon','newDeptHead','newDeptCount'].forEach(id => {
      const el = document.getElementById(id); if (el) el.value = '';
    });
  } catch (e) { showError('deptError', e.message); }
  finally { setBusy('addDeptBtn', false, '+ Add Department'); }
}

async function deleteDepartment(deptId) {
  if (!confirm('Remove this department?')) return;
  try {
    const d = await api('DELETE', '/api/hospitals/departments/' + deptId);
    window.HOSPITAL.departments = d.departments;
    localStorage.setItem('mq_hosp', JSON.stringify(window.HOSPITAL));
    renderDepartments();
  } catch (e) { alert('Failed: ' + e.message); }
}

// ─── ANALYTICS ────────────────────────────────────────────────────────────────
function renderAnalytics() {
  const el = document.getElementById('analyticsContent');
  if (!el || !window.HOSPITAL) return;
  const beds  = HOSPITAL.beds || [];
  const depts = HOSPITAL.departments || [];
  const total = beds.reduce((s, b) => s + b.total, 0);
  const avail = beds.reduce((s, b) => s + b.available, 0);
  const occ   = total > 0 ? Math.round(((total - avail) / total) * 100) : 0;
  el.innerHTML = `
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:16px;margin-bottom:20px;">
      <div style="background:var(--card);border:1px solid var(--border);border-radius:12px;padding:20px;">
        <div style="font-size:12px;color:rgba(250,247,242,0.35);text-transform:uppercase;letter-spacing:1px;margin-bottom:8px;">Bed Occupancy</div>
        <div style="font-family:Syne,sans-serif;font-size:42px;font-weight:800;color:var(--white);">${occ}<span style="font-size:20px;">%</span></div>
        <div style="background:rgba(255,255,255,0.06);border-radius:4px;height:6px;margin-top:12px;overflow:hidden;">
          <div style="width:${occ}%;height:100%;background:${occ>80?'var(--red)':occ>60?'var(--amber)':'var(--green)'};border-radius:4px;"></div>
        </div>
      </div>
      <div style="background:var(--card);border:1px solid var(--border);border-radius:12px;padding:20px;">
        <div style="font-size:12px;color:rgba(250,247,242,0.35);text-transform:uppercase;letter-spacing:1px;margin-bottom:8px;">Departments</div>
        <div style="font-family:Syne,sans-serif;font-size:42px;font-weight:800;color:var(--blue);">${depts.length}</div>
        <div style="font-size:12px;color:rgba(250,247,242,0.35);margin-top:12px;">${depts.map(d=>d.name).join(', ') || 'None added'}</div>
      </div>
    </div>
    <div style="background:var(--card);border:1px solid var(--border);border-radius:12px;padding:20px;">
      <div style="font-family:Syne,sans-serif;font-size:14px;font-weight:600;color:var(--white);margin-bottom:14px;">Bed Breakdown</div>
      ${beds.map(b => {
        const pct = b.total > 0 ? Math.round((b.available/b.total)*100) : 0;
        return `<div style="margin-bottom:12px;">
          <div style="display:flex;justify-content:space-between;font-size:13px;margin-bottom:4px;">
            <span style="color:rgba(250,247,242,0.5);text-transform:capitalize;">${b.type}</span>
            <span style="color:var(--cream);">${b.available} / ${b.total} available</span>
          </div>
          <div style="background:rgba(255,255,255,0.06);border-radius:4px;height:5px;overflow:hidden;">
            <div style="width:${pct}%;height:100%;background:var(--green);border-radius:4px;"></div>
          </div>
        </div>`;
      }).join('')}
    </div>`;
}