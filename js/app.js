// js/app.js - FORJA High Performance Engine (Versão Blindada & Corrigida)
const SUPABASE_URL = "https://pzygeoqjdyvtfpxuytvg.supabase.co";
const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InB6eWdlb3FqZHl2dGZweHV5dHZnIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTMzNjczNzMsImV4cCI6MjEwODk0MzM3M30.lme2H9a6-QyI7Hf-7-tSIfr3DuvXMk03ZJoBnOemUYU";
let supabaseClient = null;
try {
  supabaseClient = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
} catch (e) {
  console.error("Falha ao inicializar o Supabase:", e);
}

const state = {
  user: null,
  userProfile: null,
  teacher: null,
  selectedRole: 'aluno',
  authMode: 'login',
  templates: [],
  workouts: [],
  evaluations: [],
  editingEvaluationId: null,
  evaluationStep: 1,
  editingTemplateId: null,
  metricMode: 'maxWeight',
  
  // CAMPOS DE GAMIFICAÇÃO & STREAK
  xp: 0,
  level: 1,
  patente: 'Ferro Bruto',
  nextLevelXP: 500,

  // METAS E PREFERÊNCIAS SEMANAIS
  weeklyGoal: 5,
  preferredDays: [],

  activeWorkout: {
    name: "Treino Personalizado",
    exercises: []
  },
  restTimer: {
    total: 60,
    remaining: 60,
    intervalId: null,
    endAt: null
  },
  libraryContext: 'workout',
  activeGroupFilter: 'Todos',
  activeSubgroupFilter: 'Todos',
  activeEquipmentFilter: 'Todos'
};

let editingWorkoutId = null;
let editingWorkoutDraft = null;
let progressChartInstance = null;
let animationInterval = null;
const DEFAULT_FALLBACK_IMG = "data:image/svg+xml;charset=UTF-8,%3Csvg xmlns='http://www.w3.org/2000/svg' width='100' height='100' viewBox='0 0 24 24' fill='none' stroke='%23a3e635' stroke-width='1.5'%3E%3Cpath d='M6.5 6.5h11M6.5 17.5h11M4 9.5h16M4 14.5h16M2 12h20'/%3E%3C/svg%3E";

/* -------------------------------------------------------------
   CENTRAL DE NOTIFICAÇÕES FORJA
   Avisos padronizados + confirmações próprias, sem diálogos nativos.
-------------------------------------------------------------- */
(function initForjaNotifications() {
  const style = document.createElement('style');
  style.id = 'forja-notifications-style';
  style.textContent = `
    #forja-toast-region { position:fixed; top:max(18px,env(safe-area-inset-top)); right:18px; z-index:10000; width:min(calc(100vw - 36px),420px); display:flex; flex-direction:column; gap:12px; pointer-events:none; }
    .forja-toast { --notify-accent:#a3e635; position:relative; isolation:isolate; display:grid; grid-template-columns:48px minmax(0,1fr) 28px; gap:12px; align-items:start; padding:15px 15px 16px; overflow:hidden; color:#f8fafc; background:linear-gradient(125deg,#182231 0%,#101722 58%,#0b111a 100%); border:1px solid rgba(163,230,53,.22); border-radius:13px 19px 13px 19px; box-shadow:0 18px 48px rgba(0,0,0,.48),inset 0 1px 0 rgba(255,255,255,.045); pointer-events:auto; animation:forjaToastIn .28s cubic-bezier(.2,.8,.2,1) both; }
    .forja-toast:before { content:''; position:absolute; z-index:-1; width:180px;height:130px;right:-70px;top:-75px;background:radial-gradient(circle, color-mix(in srgb,var(--notify-accent) 18%,transparent),transparent 70%);pointer-events:none; }
    .forja-toast:after { content:''; position:absolute;left:0;top:0;bottom:0;width:3px;background:var(--notify-accent);box-shadow:0 0 16px color-mix(in srgb,var(--notify-accent) 55%,transparent); }
    .forja-toast.success { --notify-accent:#a3e635; border-color:rgba(163,230,53,.30); } .forja-toast.info { --notify-accent:#7dd3fc; border-color:rgba(125,211,252,.25); } .forja-toast.warning { --notify-accent:#fbbf24; border-color:rgba(251,191,36,.25); } .forja-toast.error { --notify-accent:#fb7185; border-color:rgba(251,113,133,.28); }
    .forja-toast-brand { grid-column:1/-1;display:flex;align-items:center;gap:8px;margin:-2px 0 1px 1px;color:#9aa8b8;font:800 9px/1 ui-monospace,SFMono-Regular,Menlo,monospace;letter-spacing:.19em;text-transform:uppercase; }
    .forja-toast-brand-mark { width:19px;height:19px;display:grid;place-items:center;background:var(--notify-accent);color:#101720;font:italic 950 13px/1 Arial,sans-serif;transform:skew(-9deg);box-shadow:0 0 14px color-mix(in srgb,var(--notify-accent) 25%,transparent); }
    .forja-toast-icon { width:44px;height:44px;border-radius:10px 14px 10px 14px;display:grid;place-items:center;color:#101720;background:var(--notify-accent);font-size:21px;font-weight:950;box-shadow:0 5px 18px color-mix(in srgb,var(--notify-accent) 20%,transparent); }
    .forja-toast-title { margin:1px 0 5px;font:900 12px/1.25 ui-monospace,SFMono-Regular,Menlo,monospace;letter-spacing:.075em;color:#fff;text-transform:uppercase; }
    .forja-toast-message { margin:0;color:#c5cfda;font-size:12px;line-height:1.55;white-space:pre-wrap;overflow-wrap:anywhere; }
    .forja-toast-close { width:28px;height:28px;border:1px solid rgba(148,163,184,.14);border-radius:8px;background:rgba(255,255,255,.035);color:#94a3b8;font-size:18px;cursor:pointer; }
    .forja-toast-close:hover { background:rgba(255,255,255,.1);color:#fff; }
    .forja-toast-progress { position:absolute;left:3px;bottom:0;height:3px;background:linear-gradient(90deg,var(--notify-accent),color-mix(in srgb,var(--notify-accent) 35%,#fff));box-shadow:0 0 10px color-mix(in srgb,var(--notify-accent) 40%,transparent);border-radius:0 3px 0 0;animation:forjaToastProgress linear forwards; }
    #forja-confirm-layer { position:fixed;inset:0;z-index:10001;display:grid;place-items:center;padding:20px;background:rgba(3,7,12,.82);backdrop-filter:blur(12px); }
    #forja-confirm-layer.hidden { display:none; }
    .forja-confirm-card { position:relative;width:min(100%,420px);padding:24px;background:linear-gradient(145deg,#1a2635,#0c131d);border:1px solid rgba(163,230,53,.32);border-radius:14px 22px 14px 22px;box-shadow:0 28px 80px rgba(0,0,0,.65),inset 0 1px 0 rgba(255,255,255,.05);animation:forjaToastIn .22s ease-out both; }
    .forja-confirm-card:before { content:'F';position:absolute;right:18px;top:8px;color:rgba(163,230,53,.07);font:italic 950 76px/1 Arial,sans-serif;pointer-events:none; }
    .forja-confirm-actions { display:flex;gap:10px;margin-top:22px; }
    .forja-confirm-actions button { flex:1;min-height:46px;border-radius:9px 13px 9px 13px;font:900 10px/1 ui-monospace,SFMono-Regular,Menlo,monospace;letter-spacing:.09em;transition:transform .15s,filter .15s; }
    .forja-confirm-actions button:hover { transform:translateY(-1px);filter:brightness(1.08); }
    @keyframes forjaToastIn { from { opacity:0;transform:translateY(-10px) scale(.975); } to { opacity:1;transform:translateY(0) scale(1); } }
    @keyframes forjaToastOut { to { opacity:0;transform:translateX(14px) scale(.98); } }
    @keyframes forjaToastProgress { from { width:100%; } to { width:0%; } }
    @media(max-width:480px) { #forja-toast-region { top:max(10px,env(safe-area-inset-top));left:10px;right:10px;width:auto;gap:9px; } .forja-toast { grid-template-columns:42px minmax(0,1fr) 26px;gap:10px;padding:13px 12px 15px; } .forja-toast-icon { width:40px;height:40px; } .forja-toast-title { font-size:11px; } .forja-toast-message { font-size:11px; } }
    @media(prefers-reduced-motion:reduce) { .forja-toast,.forja-confirm-card { animation:none; } .forja-toast-progress { animation:none; } }
  `;
  document.head.appendChild(style);

  function ensureRegion() {
    let region = document.getElementById('forja-toast-region');
    if (!region) {
      region = document.createElement('div');
      region.id = 'forja-toast-region';
      region.setAttribute('aria-live', 'polite');
      region.setAttribute('aria-atomic', 'false');
      document.body.appendChild(region);
    }
    return region;
  }

  function classify(message, requestedType) {
    if (requestedType) return requestedType;
    const text = String(message).toLowerCase();
    if (/erro|falha|não foi possível|nao foi possivel|inválid|invalido|não autenticado/.test(text)) return 'error';
    if (/atenção|atencao|verifique|obrigatóri|obrigatori|adicione|insira|selecione|não encontrado|nao encontrado/.test(text)) return 'warning';
    if (/sucesso|salva|salvo|criada|criado|atualizada|atualizado|concluído|concluido|finalizado/.test(text)) return 'success';
    return 'info';
  }

  function notify(message, options = {}) {
    const text = String(message ?? '');
    const type = classify(text, options.type);
    const titles = { success:'FORJADO COM SUCESSO', info:'CENTRAL FORJA', warning:'ATENÇÃO, FORJADOR', error:'FALHA NA OPERAÇÃO' };
    const icons = { success:'✓', info:'i', warning:'!', error:'×' };
    const contextualTitle = /exclu[ií]d|apag|removid/i.test(text) ? 'REGISTRO EXCLUÍDO' : /ficha/i.test(text) ? 'FICHA FORJADA' : /avaliação/i.test(text) ? 'AVALIAÇÃO REGISTRADA' : /treino/i.test(text) ? 'TREINO FORJADO' : /perfil|nome/i.test(text) ? 'PERFIL ATUALIZADO' : /meta/i.test(text) ? 'META ATUALIZADA' : titles[type];
    const region = ensureRegion();
    const toast = document.createElement('section');
    toast.className = `forja-toast ${type}`;
    toast.setAttribute('role', type === 'error' ? 'alert' : 'status');
    const brand = document.createElement('div'); brand.className='forja-toast-brand';
    const brandMark = document.createElement('span'); brandMark.className='forja-toast-brand-mark'; brandMark.textContent='F';
    const brandText = document.createElement('span'); brandText.textContent='FORJA  /  CENTRAL DE COMANDO';
    brand.append(brandMark,brandText);
    const icon = document.createElement('div'); icon.className='forja-toast-icon'; icon.textContent=icons[type];
    const content = document.createElement('div');
    const title = document.createElement('p'); title.className='forja-toast-title'; title.textContent=options.title || contextualTitle;
    const body = document.createElement('p'); body.className='forja-toast-message'; body.textContent=text;
    content.append(title,body);
    const close = document.createElement('button'); close.type='button'; close.className='forja-toast-close'; close.setAttribute('aria-label','Fechar notificação'); close.textContent='×';
    const progress = document.createElement('div'); progress.className='forja-toast-progress';
    const duration = Math.max(1800, Number(options.duration) || (type === 'error' ? 6500 : 4200));
    progress.style.animationDuration = `${duration}ms`;
    const dismiss = () => { if (!toast.isConnected) return; toast.style.animation='forjaToastOut .18s ease-in forwards'; setTimeout(()=>toast.remove(),180); };
    close.addEventListener('click',dismiss);
    toast.append(brand,icon,content,close,progress); region.appendChild(toast);
    const timer = setTimeout(dismiss,duration);
    toast.addEventListener('mouseenter',()=>{ clearTimeout(timer); progress.style.animationPlayState='paused'; });
    toast.addEventListener('mouseleave',()=>{ progress.style.animationPlayState='running'; });
    while (region.children.length > 4) region.firstElementChild.remove();
    return toast;
  }

  function confirmAction(message, options = {}) {
    return new Promise(resolve => {
      const existing = document.getElementById('forja-confirm-layer');
      if (existing) existing.remove();
      const layer = document.createElement('div'); layer.id='forja-confirm-layer'; layer.setAttribute('role','presentation');
      const card = document.createElement('section'); card.className='forja-confirm-card'; card.setAttribute('role','dialog'); card.setAttribute('aria-modal','true');
      const eyebrow = document.createElement('p'); eyebrow.className='mb-2 text-[9px] font-mono font-bold tracking-[.2em] text-brand-lime'; eyebrow.textContent='FORJA • CONFIRMAÇÃO';
      const heading = document.createElement('h2'); heading.className='text-lg font-extrabold text-white'; heading.textContent=options.title || 'Tem certeza?';
      const body = document.createElement('p'); body.className='mt-2 whitespace-pre-wrap text-sm leading-relaxed text-slate-300'; body.textContent=String(message ?? '');
      const actions = document.createElement('div'); actions.className='forja-confirm-actions';
      const cancel = document.createElement('button'); cancel.type='button'; cancel.className='border border-slate-700 bg-slate-900 text-slate-300'; cancel.textContent=options.cancelText || 'CANCELAR';
      const accept = document.createElement('button'); accept.type='button'; accept.className='bg-brand-lime text-black'; accept.textContent=options.confirmText || 'CONFIRMAR';
      let settled=false;
      const finish = value => { if(settled)return; settled=true; layer.remove(); document.removeEventListener('keydown',onKey); resolve(value); };
      const onKey = event => { if(event.key==='Escape') finish(false); if(event.key==='Enter') finish(true); };
      cancel.addEventListener('click',()=>finish(false)); accept.addEventListener('click',()=>finish(true));
      layer.addEventListener('click',event=>{if(event.target===layer)finish(false);});
      actions.append(cancel,accept); card.append(eyebrow,heading,body,actions); layer.appendChild(card); document.body.appendChild(layer);
      document.addEventListener('keydown',onKey); accept.focus();
    });
  }

  window.FORJA = window.FORJA || {};
  window.FORJA.notify = notify;
  window.FORJA.confirm = confirmAction;
})();


// Helper seguro para acessar o banco de exercícios global
function getExerciseDB() {
  if (typeof window !== 'undefined' && window.EXERCISE_DATABASE) return window.EXERCISE_DATABASE;
  if (typeof EXERCISE_DATABASE !== 'undefined') return EXERCISE_DATABASE;
  return [];
}

document.addEventListener("DOMContentLoaded", async () => {
  populateExerciseSuggestions();
  const workoutDateInput = document.getElementById("activeWorkoutDate");
  if (workoutDateInput) workoutDateInput.value = getLocalWorkoutDate();

  // Preserva alterações feitas nos campos mesmo antes de trocar de tela.
  ['activeWorkoutName', 'activeWorkoutDate'].forEach(id => {
    const field = document.getElementById(id);
    if (field) {
      field.addEventListener('input', persistActiveWorkout);
      field.addEventListener('change', persistActiveWorkout);
    }
  });

  // O navegador pode suspender timers em segundo plano. Ao voltar, recalculamos pelo relógio real.
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') refreshRestTimerFromClock();
    persistActiveWorkout();
  });
  window.addEventListener('pagehide', persistActiveWorkout);
  window.addEventListener('beforeunload', persistActiveWorkout);

  await checkSession();
});

function populateExerciseSuggestions() {
  const datalist = document.getElementById("exerciseSuggestionsList");
  const db = getExerciseDB();
  if (!datalist || db.length === 0) return;
  datalist.innerHTML = "";
  db.forEach(ex => {
    const opt = document.createElement("option");
    opt.value = ex.name;
    datalist.appendChild(opt);
  });
}

async function checkSession() {
  if (!supabaseClient) return;
  const { data: { session } } = await supabaseClient.auth.getSession();
  if (session && session.user) {
    state.user = session.user;
    await onAuthSuccess();
  } else {
    document.getElementById("authGate").classList.remove("hidden");
  }
}

/* -------------------------------------------------------------
   SISTEMA DE ABAS (TROCA DE TELAS)
-------------------------------------------------------------- */
function switchTab(targetScreenId) {
  const screens = ['home', 'templates', 'workout', 'progress', 'profile'];
  
  screens.forEach(screenName => {
    const el = document.getElementById(`screen-${screenName}`);
    if (el) {
      if (screenName === targetScreenId) {
        el.classList.remove('hidden');
      } else {
        el.classList.add('hidden');
      }
    }
  });

  screens.forEach(screenName => {
    const tabBtn = document.getElementById(`tab-${screenName}`);
    if (tabBtn) {
      if (screenName === targetScreenId) {
        tabBtn.className = "flex flex-col items-center gap-1 text-brand-lime font-bold";
      } else {
        tabBtn.className = "flex flex-col items-center gap-1 text-slate-400 hover:text-white";
      }
    }
  });

  if (targetScreenId === 'progress' && typeof updateProgressChart === 'function') {
    setTimeout(updateProgressChart, 50);
  }
}

/* -------------------------------------------------------------
   ATALHO RÁPIDO PARA INICIAR TREINO VIVO
-------------------------------------------------------------- */
function quickStartTemplate() {
  if (state.templates.length > 0) {
    loadTemplateIntoWorkout(state.templates[0].id);
  } else {
    switchTab('workout');
  }
}

/* -------------------------------------------------------------
   AUTENTICAÇÃO E PERFIL (ALUNO / PROFESSOR)
-------------------------------------------------------------- */
function selectAuthRole(role) {
  state.selectedRole = role;
  const btnAluno = document.getElementById("btnRoleAluno");
  const btnProf = document.getElementById("btnRoleProf");

  if (role === 'aluno') {
    btnAluno.className = "py-2 px-3 rounded-lg border border-brand-lime bg-brand-lime/10 text-brand-lime font-bold transition-all";
    btnProf.className = "py-2 px-3 rounded-lg border border-slate-800 bg-slate-900 text-slate-400 font-bold transition-all";
  } else {
    btnProf.className = "py-2 px-3 rounded-lg border border-brand-lime bg-brand-lime/10 text-brand-lime font-bold transition-all";
    btnAluno.className = "py-2 px-3 rounded-lg border border-slate-800 bg-slate-900 text-slate-400 font-bold transition-all";
  }
}

function switchAuthMode(mode) {
  state.authMode = mode;
  const btnLogin = document.getElementById("btnTabLogin");
  const btnRegister = document.getElementById("btnTabRegister");
  const submitText = document.getElementById("authSubmitText");
  const roleContainer = document.getElementById("roleSelectionContainer");
  const nameFieldContainer = document.getElementById("nameFieldContainer");

  if (mode === 'login') {
    btnLogin.className = "flex-1 py-2 text-xs font-mono font-bold tracking-wider rounded-lg transition-all bg-brand-lime text-black";
    btnRegister.className = "flex-1 py-2 text-xs font-mono font-bold tracking-wider rounded-lg transition-all text-slate-400 hover:text-white";
    submitText.textContent = "ACESSAR MINHA CONTA";
    if (roleContainer) roleContainer.classList.add("hidden");
    if (nameFieldContainer) nameFieldContainer.classList.add("hidden");
  } else {
    btnRegister.className = "flex-1 py-2 text-xs font-mono font-bold tracking-wider rounded-lg transition-all bg-brand-lime text-black";
    btnLogin.className = "flex-1 py-2 text-xs font-mono font-bold tracking-wider rounded-lg transition-all text-slate-400 hover:text-white";
    submitText.textContent = "CRIAR CONTA NA FORJA";
    if (roleContainer) roleContainer.classList.remove("hidden");
    if (nameFieldContainer) nameFieldContainer.classList.remove("hidden");
  }
}

async function handleAuthSubmit(e) {
  e.preventDefault();
  const email = document.getElementById("authEmail").value.trim();
  const password = document.getElementById("authPassword").value;
  const fullNameInput = document.getElementById("authFullName");
  const fullName = fullNameInput ? fullNameInput.value.trim() : email.split('@')[0];
  
  const spinner = document.getElementById("authSpinner");
  const submitBtn = document.getElementById("authSubmitBtn");

  spinner.classList.remove("hidden");
  submitBtn.disabled = true;

  try {
    if (state.authMode === 'login') {
      const { data, error } = await supabaseClient.auth.signInWithPassword({ email, password });
      if (error) throw error;
      state.user = data.user;
      await onAuthSuccess();
    } else {
      const { data, error } = await supabaseClient.auth.signUp({ 
        email, 
        password,
        options: {
          data: {
            role: state.selectedRole,
            full_name: fullName
          }
        }
      });
      if (error) throw error;
      state.user = data.user;

      if (supabaseClient && state.user) {
        await supabaseClient.from('profiles').upsert({
          id: state.user.id,
          email: email,
          role: state.selectedRole,
          full_name: fullName,
          weekly_goal: 5
        }, { onConflict: 'id' });
      }

      FORJA.notify(`Conta de ${state.selectedRole.toUpperCase()} criada com sucesso!`);
      await onAuthSuccess();
    }
  } catch (err) {
    FORJA.notify("Erro de autenticação: " + (err.message || "Verifique seus dados."));
  } finally {
    spinner.classList.add("hidden");
    submitBtn.disabled = false;
  }
}

async function fetchUserProfile() {
  if (!supabaseClient || !state.user) return;
  const { data, error } = await supabaseClient
    .from('profiles')
    .select('*')
    .eq('id', state.user.id)
    .single();

  if (!error && data) {
    state.userProfile = data;
    state.weeklyGoal = data.weekly_goal || parseInt(localStorage.getItem(`forja_goal_${state.user.id}`)) || 5;
    state.preferredDays = Array.isArray(data.preferred_days) 
      ? data.preferred_days 
      : JSON.parse(localStorage.getItem(`forja_pref_${state.user.id}`) || '[]');
    applyRoleUI(data.role);

    // Preenche input de nome na tela de perfil se existir
    const profileInput = document.getElementById("profileFullNameInput");
    if (profileInput && data.full_name) {
      profileInput.value = data.full_name;
    }
  } else {
    state.weeklyGoal = parseInt(localStorage.getItem(`forja_goal_${state.user.id}`)) || 5;
    state.preferredDays = JSON.parse(localStorage.getItem(`forja_pref_${state.user.id}`) || '[]');
  }
}

async function updateProfileFullName() {
  const input = document.getElementById("profileFullNameInput");
  if (!input) return;
  const newName = input.value.trim();

  if (!newName) {
    FORJA.notify("Insira um nome válido!");
    return;
  }

  if (!state.user) {
    FORJA.notify("Usuário não autenticado.");
    return;
  }

  if (!state.userProfile) state.userProfile = {};
  state.userProfile.full_name = newName;

  if (supabaseClient) {
    const { error } = await supabaseClient
      .from('profiles')
      .upsert({
        id: state.user.id,
        email: state.user.email,
        full_name: newName,
        weekly_goal: state.weeklyGoal || 5,
        preferred_days: state.preferredDays || []
      }, { onConflict: 'id' });

    if (error) {
      console.error("Erro ao atualizar nome no Supabase:", error);
      FORJA.notify("Erro ao atualizar nome na nuvem: " + error.message);
      return;
    }
  }

  updateHeaderProfileName();
  FORJA.notify("Nome de perfil atualizado com sucesso!");
  renderProfileStats();
}

function applyRoleUI(role) {
  const roleBadge = document.getElementById("userRoleBadge");
  if (roleBadge) {
    roleBadge.textContent = role === 'professor' ? '📋 PROFESSOR' : '🏋️ ALUNO';
    roleBadge.className = role === 'professor' 
      ? 'text-[10px] font-mono font-bold text-amber-400 bg-amber-950/40 px-2 py-0.5 rounded border border-amber-800/40'
      : 'text-[10px] font-mono font-bold text-brand-lime bg-brand-lime/10 px-2 py-0.5 rounded border border-brand-lime/30';
  }
}


function getProfileDisplayName() {
  const profileName = state.userProfile?.full_name?.trim();
  const metadataName = state.user?.user_metadata?.full_name?.trim();
  const emailName = state.user?.email ? state.user.email.split('@')[0] : '';
  return profileName || metadataName || emailName || 'Atleta';
}

function updateHeaderProfileName() {
  const headerName = document.getElementById('topUserEmail');
  if (headerName) headerName.textContent = getProfileDisplayName();
}

const FORJA_DAILY_MOTIVATIONS = [
  'A disciplina de hoje constrói a força de amanhã.',
  'Não espere pela motivação. Honre o compromisso que você assumiu.',
  'Cada treino concluído é mais um passo na sua evolução.',
  'A constância transforma esforço em resultado.',
  'Seu ritmo é seu. O importante é continuar avançando.',
  'Resultados sólidos nascem de hábitos consistentes.',
  'Treine com propósito. Evolua com inteligência.',
  'A sua próxima conquista começa com a decisão de hoje.',
  'Não precisa ser perfeito. Precisa ser constante.',
  'A força que você procura cresce a cada repetição.',
  'Faça por você. Faça pelo que ainda quer conquistar.',
  'O progresso acontece quando você não abandona o processo.',
  'Um treino de cada vez. Uma evolução de cada vez.',
  'A diferença está em continuar, mesmo nos dias difíceis.',
  'Seu esforço de hoje merece o seu melhor.',
  'Construa uma rotina da qual você tenha orgulho.',
  'Respeite seu processo e não interrompa sua evolução.',
  'A consistência é o caminho entre objetivo e conquista.',
  'Mais foco no processo. Mais confiança nos resultados.',
  'Cada sessão é uma oportunidade de ficar mais forte.',
  'Seja paciente com o processo e firme com seus objetivos.',
  'Disciplina é continuar cuidando de você.',
  'Transforme intenção em ação. Comece pelo próximo treino.',
  'Você está construindo algo maior a cada semana.',
  'O resultado é consequência de escolhas repetidas.',
  'Mantenha o foco. Seu progresso está em construção.',
  'A melhor hora para continuar é agora.',
  'Treine com presença. Cada repetição tem seu valor.',
  'Não deixe um dia difícil apagar sua trajetória.',
  'A vitória de hoje pode ser simplesmente não desistir.',
  'Compromisso diário. Evolução contínua.',
  'Seu objetivo merece constância, não pressa.',
  'O próximo nível começa com uma atitude hoje.',
  'Cuide do processo e deixe o progresso aparecer.',
  'A sua jornada fica mais forte a cada escolha consciente.',
  'Não subestime o poder de voltar e continuar.',
  'Treinar é renovar o compromisso com você mesmo.',
  'A consistência de hoje será a sua confiança amanhã.',
  'Faça o possível hoje. Amanhã você continua evoluindo.',
  'Seu progresso merece paciência, foco e dedicação.',
  'A meta é evoluir, não provar nada a ninguém.',
  'Continue. O trabalho que você faz por você importa.',
  'A intensidade do seu treino começa na decisão de não desistir.',
  'Não treine no automático. Esteja presente em cada repetição.',
  'Respeite o processo. A evolução não acontece de um dia para o outro.',
  'Disciplina é manter o compromisso mesmo quando a motivação não aparece.',
  'Desligue as distrações. Ligue o foco nos seus objetivos.',
  'O foco transforma esforço em resultado.',
  'Não divida sua atenção com aquilo que não contribui para sua evolução.',
  'Não pare porque está difícil. Continue porque vale a pena.',
  'Grandes resultados são construídos nos dias em que você pensa em desistir.',
  'A transformação acontece quando desistir deixa de ser uma opção.',
  'Seu limite de hoje pode ser o ponto de partida de amanhã.',
  'Acredite no processo, mantenha a disciplina e deixe os resultados falarem.',
  'Não espere pela vontade. Construa o hábito.',
  'Você é capaz de muito mais do que imagina. Continue!',
  'Não importa quantas vezes precise recomeçar. O importante é continuar.',
  'O seu futuro agradece cada esforço que você faz hoje.',
  'A evolução exige paciência, mas recompensa a persistência.',
  'Transforme seus objetivos em compromissos, não em promessas.'
];

function getDailyMotivationPhrase(userId) {
  const today = new Date();
  const dateKey = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
  const storageKey = `forja_daily_motivation_${userId || 'guest'}`;
  let saved = null;
  try { saved = JSON.parse(localStorage.getItem(storageKey) || 'null'); } catch (_) {}
  if (saved?.date === dateKey && saved?.phrase) return saved.phrase;

  let remaining = Array.isArray(saved?.remaining) ? saved.remaining.filter(p => FORJA_DAILY_MOTIVATIONS.includes(p)) : [];
  let lastPhrase = saved?.phrase || saved?.lastPhrase || '';
  if (!remaining.length) {
    remaining = [...FORJA_DAILY_MOTIVATIONS];
    for (let i = remaining.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [remaining[i], remaining[j]] = [remaining[j], remaining[i]];
    }
    if (remaining.length > 1 && remaining[remaining.length - 1] === lastPhrase) {
      [remaining[0], remaining[remaining.length - 1]] = [remaining[remaining.length - 1], remaining[0]];
    }
  }
  const phrase = remaining.pop();
  try {
    localStorage.setItem(storageKey, JSON.stringify({ date: dateKey, phrase, lastPhrase: phrase, remaining }));
  } catch (err) {
    console.warn('Não foi possível salvar a frase diária do FORJA:', err);
  }
  return phrase;
}

async function onAuthSuccess() {
  document.getElementById("authGate").classList.add("hidden");
  document.getElementById("profileUserEmail").textContent = state.user.email;
  
  await fetchUserProfile();
  updateHeaderProfileName();
  await fetchUserData();
  await fetchEvaluations();

  const recoveredWorkout = restoreActiveWorkout();
  renderAll();
  if (recoveredWorkout) {
    renderActiveWorkout();
    switchTab('workout');
    FORJA.notify('Treino em andamento recuperado. Você pode continuar de onde parou.');
  } else {
    switchTab('home');
  }
}

async function handleLogout() {
  if (supabaseClient) {
    await supabaseClient.auth.signOut();
  }
  state.user = null;
  state.workouts = [];
  state.templates = [];
  state.evaluations = [];
  document.getElementById("authGate").classList.remove("hidden");
}

async function fetchUserData() {
  if (!supabaseClient || !state.user) return;

  const { data: tpls } = await supabaseClient
    .from('templates')
    .select('*')
    .eq('user_id', state.user.id);

  if (tpls) {
    state.templates = tpls.map(t => ({
      ...t,
      title: t.title || t.name || 'Sem título'
    }));
  }

  const { data: wks } = await supabaseClient
    .from('workouts')
    .select('*')
    .eq('user_id', state.user.id);

  if (wks && wks.length > 0) {
    state.workouts = wks.map(w => ({
      ...w,
      exercises: typeof w.exercises === 'string' ? JSON.parse(w.exercises) : (w.exercises || [])
    })).sort((a, b) => new Date(a.date || 0) - new Date(b.date || 0));
    
    state.xp = state.workouts.length * 150;
  } else {
    state.workouts = [];
    state.xp = 0;
  }
  
  populateWorkoutTemplateSelect();
}

function populateWorkoutTemplateSelect() {
  const select = document.getElementById("workoutTemplateSelect");
  if (!select) return;
  
  select.innerHTML = `<option value="">Carregar de uma Ficha...</option>`;
  state.templates.forEach(tpl => {
    const opt = document.createElement("option");
    opt.value = tpl.id;
    opt.textContent = `${tpl.division ? '[' + tpl.division + '] ' : ''}${tpl.title || tpl.name}`;
    select.appendChild(opt);
  });
}

async function fetchEvaluations() {
  if (!supabaseClient || !state.user) return;
  try {
    const { data, error } = await supabaseClient
      .from('avaliacoes_fisicas')
      .select('*')
      .eq('user_id', state.user.id)
      .order('created_at', { ascending: false });

    if (error) throw error;
    state.evaluations = (data || []).map(mapEvaluationFromDatabase);
  } catch (e) {
    console.error('Erro ao carregar avaliações físicas:', e);
    state.evaluations = [];
  }
}

/* -------------------------------------------------------------
   RENDERIZAÇÃO GERAL (FICHAS, HISTÓRICO, GRÁFICOS & PERFIL)
-------------------------------------------------------------- */
function renderAll() {
  renderPhysicalEvaluations();
  renderTemplates();
  renderWorkoutsHistory();
  renderProfileStats();
  populateProgressExerciseSelect();
  populateWorkoutTemplateSelect();

  if (typeof renderGamificationCard === 'function') {
    renderGamificationCard();
  }

  if (typeof updateProgressChart === 'function') updateProgressChart();
}

function renderTemplates() {
  const container = document.getElementById("templatesList");
  if (!container) return;
  container.innerHTML = "";

  if (state.templates.length === 0) {
    container.innerHTML = `<div class="p-8 text-center text-xs font-mono text-slate-500 border border-dashed border-slate-800 rounded-xl">Nenhuma ficha criada ainda. Clique em "+ Criar Ficha" acima.</div>`;
    return;
  }

  state.templates.forEach((tpl, index) => {
    const div = document.createElement("div");
    div.className = "bg-[#111620] rounded-2xl tactical-border overflow-hidden transition-all";
    
    const exercisesConfig = tpl.exercises_config || [];
    
    let totalSeries = 0;
    let cardioCount = 0;
    exercisesConfig.forEach(ex => {
      const isCardio = ex.type === 'cardio' || isCardioExercise(ex.name);
      if (isCardio) cardioCount++;
      else totalSeries += (parseInt(ex.sets) || 3);
    });
    const templateWorkload = [
      totalSeries > 0 ? `${totalSeries} séries` : '',
      cardioCount > 0 ? `${cardioCount} cardio` : ''
    ].filter(Boolean).join(' · ');

    const isOpen = index === 0 ? 'open' : '';

    div.innerHTML = `
      <details ${isOpen} class="group">
        <summary class="p-4 cursor-pointer flex justify-between items-center select-none hover:bg-slate-900/50 transition-all list-none">
          <div class="pr-2 space-y-0.5">
            <span class="text-[9px] font-mono text-brand-lime font-bold uppercase tracking-wider block">Divisão ${tpl.division || 'A'}</span>
            <h3 class="text-sm font-display font-bold text-white">${tpl.title || tpl.name}</h3>
            <div class="flex items-center gap-3 pt-1 text-[10px] font-mono text-slate-400">
              <span class="inline-flex items-center gap-1.5">
                <span class="w-[18px] h-[18px] rounded-[5px] bg-[#263421] inline-flex items-center justify-center shrink-0">
                  <svg viewBox="0 0 24 24" class="w-3 h-3 text-[#A3E635]" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <path d="M6 9v6M3 8v8M6 12h12M18 9v6M21 8v8"/>
                  </svg>
                </span>
                <span>${exercisesConfig.length} ${exercisesConfig.length === 1 ? 'exercício' : 'exercícios'}</span>
              </span>
              <span class="inline-flex items-center gap-1.5">
                <span class="w-[18px] h-[18px] rounded-[5px] bg-[#263421] inline-flex items-center justify-center shrink-0">
                  <svg viewBox="0 0 24 24" class="w-3 h-3 text-[#A3E635]" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <path d="m12 2 9 5-9 5-9-5 9-5Z"/>
                    <path d="m3 12 9 5 9-5"/>
                    <path d="m3 17 9 5 9-5"/>
                  </svg>
                </span>
                <span>${templateWorkload || `${exercisesConfig.length} exercícios`}</span>
              </span>
            </div>
          </div>
          
          <div class="flex items-center gap-2" onclick="event.stopPropagation()">
            <button onclick="loadTemplateIntoWorkout('${tpl.id}')"
              class="h-[38px] px-3 bg-[#A3E635] text-[#17210A] font-mono font-bold text-[10px] rounded-xl hover:brightness-110 active:scale-[0.97] transition-all flex items-center justify-center gap-1.5 shadow-sm"
              title="Iniciar treino" aria-label="Iniciar treino">
              <svg viewBox="0 0 24 24" class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="m13 2-3 8h7l-6 12 1-9H5l8-11Z"/>
              </svg>
              Iniciar
            </button>
            <button onclick="openEditTemplateModal('${tpl.id}')"
              class="w-[38px] h-[38px] bg-[#202B3D] text-[#DCE6F5] rounded-xl hover:bg-[#2B394F] active:scale-[0.97] transition-all inline-flex items-center justify-center"
              title="Editar ficha" aria-label="Editar ficha">
              <svg viewBox="0 0 24 24" class="w-[17px] h-[17px]" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="m16 4 4 4"/>
                <path d="M4 20l4.5-1 10.8-10.8a2.1 2.1 0 0 0-3-3L5.5 16 4 20Z"/>
              </svg>
            </button>
            <button onclick="deleteTemplate('${tpl.id}')"
              class="w-[38px] h-[38px] bg-[#321D25] text-[#FB7185] rounded-xl hover:bg-[#482631] active:scale-[0.97] transition-all inline-flex items-center justify-center"
              title="Excluir ficha" aria-label="Excluir ficha">
              <svg viewBox="0 0 24 24" class="w-[17px] h-[17px]" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M3 6h18"/>
                <path d="M8 6V4h8v2"/>
                <path d="m19 6-1 14H6L5 6"/>
                <path d="M10 11v5M14 11v5"/>
              </svg>
            </button>
          </div>
        </summary>

        <div class="p-4 pt-0 border-t border-slate-800/80 space-y-2 mt-2">
          <div class="flex justify-between items-center pb-1">
            <span class="text-[10px] font-mono uppercase text-slate-500 tracking-wider">Composição da Ficha</span>
          </div>

          ${exercisesConfig.length === 0 ? '<p class="text-xs font-mono text-slate-500 text-center py-2">Nenhum exercício configurado.</p>' : ''}
          
          ${exercisesConfig.map(ex => `
            <div class="flex justify-between items-center text-xs font-mono text-slate-300 bg-slate-950/40 px-3 py-2 rounded-xl border border-slate-800/60">
              <span class="truncate pr-2">• ${ex.name}</span>
              <span class="text-slate-400 flex-shrink-0 text-[11px]">${(ex.type === 'cardio' || isCardioExercise(ex.name)) ? `Cardio · ${ex.durationMin || 20} min` : `${ex.sets || 3} séries (${ex.rest || 60}s)`}</span>
            </div>
          `).join('')}

          <div class="pt-2 text-center">
            <button type="button" onclick="this.closest('details').removeAttribute('open')" class="text-[10px] font-mono text-slate-500 hover:text-slate-300 underline">
              ▲ Recolher exercícios
            </button>
          </div>
        </div>

        <div class="px-4 pb-3 pt-0 group-open:hidden text-center border-t border-slate-800/40">
          <span class="text-[10px] font-mono text-brand-lime/80 hover:text-brand-lime cursor-pointer inline-flex items-center gap-1 pt-2">
            Ver exercícios ▼
          </span>
        </div>
      </details>
    `;
    container.appendChild(div);
  });
}

function renderWorkoutsHistory() {
  const container = document.getElementById("workoutsHistoryList");
  if (!container) return;
  container.innerHTML = "";

  if (!state.workouts || state.workouts.length === 0) {
    container.innerHTML = `<div class="p-4 text-center text-[11px] font-mono text-slate-500">Nenhum treino concluído ainda.</div>`;
    return;
  }

  [...state.workouts]
    .sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")))
    .forEach(wk => {
      const workoutIndex = state.workouts.indexOf(wk);
      const exercises = Array.isArray(wk.exercises) ? wk.exercises : [];
      const exercisesCount = exercises.length;
      const durationMin = wk.duration_min || 50;
      const formattedDate = formatWorkoutDate(wk.date);
      const safeName = escapeEvaluationText(wk.name || "Treino realizado");

      const exerciseDetails = exercises.length
        ? exercises.map((ex, exIndex) => {
            const sets = Array.isArray(ex.sets) ? ex.sets : [];
            const isCardio = ex.type === "cardio" || isCardioExercise(ex.name);
            const setDetails = sets.length ? sets.map((set, setIndex) => {
              if (isCardio) {
                const minutes = Number(set.timeMin || 0);
                const seconds = Number(set.timeSec || 0);
                const distance = Number(set.distanceKm || 0);
                const calories = Number(set.calories || 0);
                return `<div class="flex flex-wrap gap-x-3 gap-y-1 text-[10px] text-slate-400">
                  <span>Etapa ${setIndex + 1}</span><span>${minutes}min ${seconds}s</span>
                  <span>${distance.toLocaleString("pt-BR")} km</span>
                  ${calories ? `<span>${calories} kcal</span>` : ""}
                  <span class="${set.completed ? "text-brand-lime" : "text-slate-500"}">${set.completed ? "Concluído" : "Não concluído"}</span>
                </div>`;
              }
              return `<div class="flex flex-wrap gap-x-3 gap-y-1 text-[10px] text-slate-400">
                <span>Série ${setIndex + 1}</span>
                <span>${Number(set.weight || 0).toLocaleString("pt-BR")} kg</span>
                <span>${Number(set.reps || 0)} reps</span>
                <span class="${set.completed ? "text-brand-lime" : "text-slate-500"}">${set.completed ? "Concluída" : "Não concluída"}</span>
              </div>`;
            }).join("") : '<p class="text-[10px] text-slate-500">Sem detalhes de séries registrados.</p>';
            return `<article class="rounded-lg bg-slate-950/70 p-2.5 space-y-1.5">
              <p class="text-[11px] font-bold text-white">${exIndex + 1}. ${escapeEvaluationText(ex.name || "Exercício")}</p>
              ${setDetails}
            </article>`;
          }).join("")
        : '<p class="text-[10px] text-slate-500">Este registro não possui exercícios detalhados.</p>';

      const div = document.createElement("details");
      div.className = "bg-slate-900/80 p-3 rounded-xl tactical-border text-xs font-mono";
      div.innerHTML = `
        <summary class="flex justify-between items-center gap-3 cursor-pointer list-none">
          <div class="space-y-0.5 min-w-0">
            <p class="font-bold text-white uppercase truncate">${safeName}</p>
            <div class="flex items-center gap-1.5 text-[10px] text-slate-400">
              <span>${formattedDate}</span><span>·</span><span>${durationMin} min</span>
            </div>
          </div>
          <div class="text-right space-y-0.5 shrink-0">
            <span class="text-brand-lime font-bold block">${Number(wk.total_volume_kg || 0).toLocaleString("pt-BR")} kg</span>
            <span class="text-[10px] text-slate-400 block">${exercisesCount} ${exercisesCount === 1 ? "exercício" : "exercícios"}</span>
            <span class="text-[9px] text-brand-lime">VER DETALHES ▼</span>
          </div>
        </summary>
        <div class="mt-3 flex flex-wrap justify-start gap-2">
          <button type="button" onclick="openForjaWorkoutShareFromHistory(${workoutIndex})" class="rounded-lg border border-brand-lime/40 bg-brand-lime/10 px-3 py-2 text-[10px] font-bold tracking-wider text-brand-lime hover:bg-brand-lime hover:text-black">COMPARTILHAR</button>
          <button type="button" onclick='openWorkoutEditor("${String(wk.id || "").replace(/[^a-zA-Z0-9-]/g, "")}")' class="rounded-lg border border-slate-700 bg-slate-800/70 px-3 py-2 text-[10px] font-bold tracking-wider text-slate-300 hover:bg-slate-700">EDITAR REGISTRO</button>
          <button type="button" onclick='deleteWorkoutRecord("${String(wk.id || "").replace(/[^a-zA-Z0-9-]/g, "")}")' class="rounded-lg border border-red-900/60 bg-red-950/20 px-3 py-2 text-[10px] font-bold tracking-wider text-red-400 hover:bg-red-900/40">EXCLUIR TREINO</button>
        </div>
        <div class="mt-3 pt-3 border-t border-slate-800 space-y-2">${exerciseDetails}</div>
      `;
      container.appendChild(div);
    });
}

function closeWeeklyDayDetails() {
  const modal = document.getElementById('weeklyDayDetailsModal');
  if (!modal) return;
  modal.classList.add('hidden');
  document.body.classList.remove('overflow-hidden');
}

function openWeeklyDayDetails(dateStr) {
  const modal = document.getElementById('weeklyDayDetailsModal');
  const title = document.getElementById('weeklyDayDetailsTitle');
  const dateLabel = document.getElementById('weeklyDayDetailsDate');
  const content = document.getElementById('weeklyDayDetailsContent');
  if (!modal || !title || !dateLabel || !content) return;

  const dayDate = new Date(`${dateStr}T00:00:00`);
  const weekday = dayDate.toLocaleDateString('pt-BR', { weekday: 'long' });
  title.textContent = `Atividades de ${weekday}`;
  dateLabel.textContent = formatWorkoutDate(dateStr);

  const dayWorkouts = (state.workouts || [])
    .filter(workout => String(workout.date || '').slice(0, 10) === dateStr)
    .sort((a, b) => {
      const aTime = a.created_at ? new Date(a.created_at).getTime() : 0;
      const bTime = b.created_at ? new Date(b.created_at).getTime() : 0;
      return aTime - bTime;
    });

  if (!dayWorkouts.length) {
    content.innerHTML = '<div class="rounded-xl border border-slate-800 bg-slate-900/70 p-4 text-center text-xs text-slate-400">Nenhuma atividade encontrada nesta data.</div>';
  } else {
    content.innerHTML = dayWorkouts.map((workout, workoutIndex) => {
      const exercises = Array.isArray(workout.exercises) ? workout.exercises : [];
      const hasCardio = exercises.some(ex => ex?.type === 'cardio' || isCardioExercise(ex?.name || ''));
      const hasStrength = exercises.some(ex => !(ex?.type === 'cardio' || isCardioExercise(ex?.name || '')));
      const activityType = hasCardio && hasStrength ? 'Atividade mista' : hasCardio ? 'Cardio' : 'Musculação';
      const typeClass = hasCardio && !hasStrength ? 'text-sky-300 bg-sky-400/10 border-sky-400/20' : 'text-brand-lime bg-brand-lime/10 border-brand-lime/20';
      const time = workout.created_at && !Number.isNaN(new Date(workout.created_at).getTime())
        ? new Date(workout.created_at).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
        : '';
      const exerciseMarkup = exercises.length ? exercises.map(exercise => {
        const isCardio = exercise?.type === 'cardio' || isCardioExercise(exercise?.name || '');
        const sets = Array.isArray(exercise?.sets) ? exercise.sets : [];
        const completedSets = sets.filter(set => {
          if (!set?.completed) return false;
          if (isCardio) return (Number(set.timeMin) || 0) > 0 || (Number(set.timeSec) || 0) > 0 || (Number(set.distanceKm) || 0) > 0 || (Number(set.calories) || 0) > 0;
          return (Number(set.weight) || 0) > 0 || (Number(set.reps) || 0) > 0;
        });
        const setMarkup = completedSets.length ? completedSets.map((set, index) => {
          if (isCardio) {
            const minutes = (Number(set.timeMin) || 0) + ((Number(set.timeSec) || 0) / 60);
            const distance = Number(set.distanceKm) || 0;
            const calories = Number(set.calories) || 0;
            return `<span class="inline-flex rounded-md bg-slate-950/80 px-2 py-1 text-[10px] text-slate-300">${minutes ? `${weeklyReportFormatNumber(minutes, 1)} min` : ''}${distance ? `${minutes ? ' · ' : ''}${weeklyReportFormatNumber(distance, 2)} km` : ''}${calories ? ` · ${calories} kcal` : ''}</span>`;
          }
          return `<span class="inline-flex rounded-md bg-slate-950/80 px-2 py-1 text-[10px] text-slate-300">${weeklyReportFormatNumber(set.weight)} kg × ${Number(set.reps) || 0} reps</span>`;
        }).join('') : '<span class="text-[10px] text-slate-500">Sem registro de séries concluídas.</span>';
        return `<div class="rounded-lg border border-slate-800/80 bg-slate-950/50 p-2.5 space-y-2">
          <div class="flex items-start justify-between gap-2"><p class="min-w-0 text-xs font-semibold text-white">${escapeEvaluationText(exercise?.name || 'Exercício')}</p><span class="shrink-0 text-[9px] font-mono uppercase ${isCardio ? 'text-sky-300' : 'text-slate-400'}">${isCardio ? 'Cardio' : 'Musculação'}</span></div>
          <div class="flex flex-wrap gap-1.5">${setMarkup}</div>
        </div>`;
      }).join('') : '<p class="text-[10px] text-slate-500">Este registro não possui exercícios detalhados.</p>';
      const duration = Number(workout.duration_min) > 0 ? `${Number(workout.duration_min)} min` : '';
      const volume = Number(workout.total_volume_kg) > 0 ? `${weeklyReportFormatNumber(workout.total_volume_kg)} kg de volume` : '';
      const meta = [time, duration, volume].filter(Boolean).join(' · ');
      return `<article class="rounded-xl border border-slate-800 bg-slate-900/80 p-3 space-y-3">
        <div class="flex items-start justify-between gap-2">
          <div class="min-w-0"><p class="text-[9px] font-mono uppercase tracking-wider text-slate-500">Atividade ${workoutIndex + 1}${time ? ` · ${time}` : ''}</p><h4 class="mt-0.5 break-words text-sm font-bold text-white">${escapeEvaluationText(workout.name || 'Treino realizado')}</h4>${meta ? `<p class="mt-1 text-[10px] text-slate-400">${meta}</p>` : ''}</div>
          <span class="shrink-0 rounded-full border px-2 py-1 text-[9px] font-mono ${typeClass}">${activityType}</span>
        </div>
        <div class="space-y-2">${exerciseMarkup}</div>
      </article>`;
    }).join('');
  }

  modal.classList.remove('hidden');
  document.body.classList.add('overflow-hidden');
  const closeButton = document.getElementById('weeklyDayDetailsClose');
  if (closeButton) closeButton.focus();
}

function renderProfileStats() {
  const countEl = document.getElementById("profileWorkoutsCount");
  const volumeEl = document.getElementById("statWeeklyVolume");
  const bigSessionsCount = document.getElementById("bigSessionsCount");
  const goalTotalDivider = document.getElementById("goalTotalDivider");
  const metaHeaderLabel = document.getElementById("metaHeaderLabel");
  const daysGrid = document.getElementById("weeklyDaysGrid");
  const progressBar = document.getElementById("weekProgressBar");
  const weeklyPercentageText = document.getElementById("weeklyPercentageText");
  const greetingTitle = document.getElementById("homeGreetingTitle");
  const dailyPhrase = document.getElementById("homeDailyPhrase");
  const motivationBanner = document.getElementById("homeMotivationBanner");
  const motivationText = document.getElementById("homeMotivationText");
  const volumeComparisonBadge = document.getElementById("volumeComparisonBadge");

  if (greetingTitle && state.user) {
    greetingTitle.textContent = `Bem-vindo de volta, ${getProfileDisplayName()}! 💪`;
  }
  if (dailyPhrase) {
    dailyPhrase.textContent = getDailyMotivationPhrase(state.user?.id);
  }

  if (countEl) countEl.textContent = state.workouts.length;

  const today = new Date();
  const currentDayOfWeek = today.getDay();
  
  const mondayCurrent = new Date(today);
  const diffToMonday = currentDayOfWeek === 0 ? -6 : 1 - currentDayOfWeek;
  mondayCurrent.setDate(today.getDate() + diffToMonday);
  mondayCurrent.setHours(0, 0, 0, 0);

  const mondayPrevious = new Date(mondayCurrent);
  mondayPrevious.setDate(mondayPrevious.getDate() - 7);

  let currentWeekVolume = 0;
  let previousWeekVolume = 0;
  let workoutsThisWeek = 0;

  const weekDays = [
    { label: 'SEG' }, { label: 'TER' }, { label: 'QUA' }, { label: 'QUI' }, { label: 'SEX' }, { label: 'SÁB' }, { label: 'DOM' }
  ];

  const formattedWeekDays = weekDays.map((d, idx) => {
    const targetDate = new Date(mondayCurrent);
    targetDate.setDate(mondayCurrent.getDate() + idx);
    return {
      label: d.label,
      dateStr: targetDate.toISOString().split('T')[0]
    };
  });

  if (daysGrid) {
    daysGrid.innerHTML = "";
    formattedWeekDays.forEach(dayObj => {
      const workoutsOnThisDay = state.workouts.filter(w => w.date === dayObj.dateStr);
      const trainedOnDay = workoutsOnThisDay.length > 0;
      workoutsThisWeek += workoutsOnThisDay.length;

      const dayBox = document.createElement("div");
      dayBox.className = "flex flex-col items-center gap-1.5";
      const dayButton = document.createElement("button");
      dayButton.type = "button";
      dayButton.className = `w-full aspect-square rounded-xl flex items-center justify-center transition-all ${
        trainedOnDay
          ? 'bg-brand-lime text-black shadow-md glow-lime font-bold hover:brightness-110 active:scale-95 cursor-pointer focus:outline-none focus:ring-2 focus:ring-brand-lime focus:ring-offset-2 focus:ring-offset-[#111620]'
          : 'bg-slate-900/90 text-slate-400 border border-slate-800/60 cursor-default'
      }`;
      dayButton.innerHTML = `<span class="text-xs font-bold">${trainedOnDay ? '✓' : '-'}</span>`;
      if (trainedOnDay) {
        dayButton.setAttribute('aria-label', `Ver atividades de ${dayObj.label.toLowerCase()} ${formatWorkoutDate(dayObj.dateStr)}`);
        dayButton.title = 'Ver atividades realizadas';
        dayButton.addEventListener('click', () => openWeeklyDayDetails(dayObj.dateStr));
      } else {
        dayButton.disabled = true;
        dayButton.setAttribute('aria-label', `${dayObj.label}: nenhum treino registrado`);
      }
      const dayLabel = document.createElement("span");
      dayLabel.className = `text-[10px] font-mono ${trainedOnDay ? 'text-brand-lime font-bold' : 'text-slate-400'}`;
      dayLabel.textContent = dayObj.label;
      dayBox.append(dayButton, dayLabel);
      daysGrid.appendChild(dayBox);
    });
  }

  state.workouts.forEach(w => {
    if (!w.date) return;
    const wDate = new Date(w.date + 'T00:00:00');
    const vol = w.total_volume_kg || 0;

    if (wDate >= mondayCurrent) {
      currentWeekVolume += vol;
    } else if (wDate >= mondayPrevious && wDate < mondayCurrent) {
      previousWeekVolume += vol;
    }
  });

  if (volumeEl) volumeEl.innerHTML = `${currentWeekVolume.toLocaleString('pt-BR')} <span class="text-xs text-slate-500">kg</span>`;

  if (volumeComparisonBadge) {
    if (previousWeekVolume > 0) {
      const percentDiff = Math.round(((currentWeekVolume - previousWeekVolume) / previousWeekVolume) * 100);
      if (percentDiff !== 0) {
        const sign = percentDiff > 0 ? '+' : '';
        volumeComparisonBadge.textContent = `${sign}${percentDiff}% vs semana anterior`;
        volumeComparisonBadge.classList.remove('hidden');
      } else {
        volumeComparisonBadge.classList.add('hidden');
      }
    } else {
      volumeComparisonBadge.classList.add('hidden');
    }
  }

  const weeklyTarget = state.weeklyGoal || 5;
  if (motivationBanner && motivationText) {
    if (workoutsThisWeek > 0) {
      motivationBanner.classList.remove('hidden');
      motivationText.textContent = `${workoutsThisWeek} ${workoutsThisWeek === 1 ? 'sessão' : 'sessões'} Forjadas nesta semana. Mantenha a consistência!`;
    } else {
      motivationBanner.classList.remove('hidden');
      motivationText.textContent = `Sua meta é ${weeklyTarget} treinos esta semana. Vamos iniciar o primeiro?`;
    }
  }

  const formattedCount = String(workoutsThisWeek).padStart(2, '0');
  const formattedTarget = String(weeklyTarget).padStart(2, '0');

  if (bigSessionsCount) bigSessionsCount.textContent = formattedCount;
  if (goalTotalDivider) goalTotalDivider.textContent = `/ ${formattedTarget}`;
  if (metaHeaderLabel) metaHeaderLabel.textContent = `Meta: ${weeklyTarget} dias/semana`;

  const percentage = Math.min(Math.round((workoutsThisWeek / weeklyTarget) * 100), 100);
  if (progressBar) progressBar.style.width = `${percentage}%`;
  if (weeklyPercentageText) weeklyPercentageText.textContent = `${percentage}% da meta semanal concluída`;

  renderWorkoutsHistory();
}

function populateProgressExerciseSelect() {
  const select = document.getElementById("progressExerciseSelect");
  if (!select) return;
  
  const uniqueExercises = new Set();
  state.workouts.forEach(w => {
    if (w.exercises) w.exercises.forEach(e => { if (e.name) uniqueExercises.add(e.name); });
  });
  state.templates.forEach(t => {
    if (t.exercises_config) t.exercises_config.forEach(e => { if (e.name) uniqueExercises.add(e.name); });
  });

  select.innerHTML = "";
  if (uniqueExercises.size === 0) {
    select.innerHTML = `<option value="">Nenhum exercício registrado</option>`;
    return;
  }

  uniqueExercises.forEach(exName => {
    const opt = document.createElement("option");
    opt.value = exName;
    opt.textContent = exName;
    select.appendChild(opt);
  });

  if (typeof updateProgressChart === 'function') {
    updateProgressChart();
  }
}

/* -------------------------------------------------------------
   CÁLCULOS BIOMECÂNICOS (1RM, PR & CARDIO)
-------------------------------------------------------------- */
function calculate1RM(weight, reps) {
  if (!weight || weight <= 0) return 0;
  if (!reps || reps <= 1) return weight;
  return Math.round(weight * (1 + reps / 30));
}

function getMaxHistoricalWeight(exerciseName) {
  let max = 0;
  state.workouts.forEach(w => {
    if (!w.exercises) return;
    w.exercises.forEach(e => {
      if (e.name && e.name.trim().toLowerCase() === exerciseName.trim().toLowerCase()) {
        e.sets.forEach(s => {
          const wVal = parseFloat(s.weight) || 0;
          if (wVal > max) max = wVal;
        });
      }
    });
  });
  return max;
}

function isCardioExercise(exerciseName) {
  const db = getExerciseDB();
  const ex = db.find(e => e.name.toLowerCase() === exerciseName.toLowerCase());
  return ex ? (ex.type === 'cardio' || ex.group === 'Cardio') : false;
}

function createCardioSet(overrides = {}) {
  return { timeMin: 0, timeSec: 0, distanceKm: 0, avgSpeedKmh: 0, calories: 0, intensity: 'moderada', resistanceLevel: '', completed: false, ...overrides };
}

function calculateCardioSpeed(set) {
  const minutes = (parseFloat(set.timeMin) || 0) + ((parseFloat(set.timeSec) || 0) / 60);
  const distance = parseFloat(set.distanceKm) || 0;
  return minutes > 0 && distance > 0 ? Number((distance / (minutes / 60)).toFixed(2)) : 0;
}


/* -------------------------------------------------------------
   ARSENAL DE EXERCÍCIOS & MODAIS COM SUPORTE A ANIMAÇÃO FLIP
-------------------------------------------------------------- */
function openExerciseLibraryModal(context = 'workout') {
  state.libraryContext = context;
  state.activeGroupFilter = 'Todos';
  state.activeSubgroupFilter = 'Todos';
  state.activeEquipmentFilter = 'Todos';
  const search = document.getElementById("librarySearchInput");
  if (search) search.value = "";
  populateLibraryEquipmentFilter();
  document.getElementById("modalExerciseLibrary").classList.remove("hidden");
  renderExerciseLibraryList();
}

function closeExerciseLibraryModal() {
  document.getElementById("modalExerciseLibrary").classList.add("hidden");
}

function filterByGroup(group) {
  state.activeGroupFilter = group;
  state.activeSubgroupFilter = 'Todos';
  renderExerciseLibraryList();
}

function filterBySubgroup(subgroup) {
  state.activeSubgroupFilter = subgroup;
  renderExerciseLibraryList();
}

function renderLibraryGroupNavigation() {
  const host = document.getElementById('libraryGroupFilters');
  if (!host) return;

  const order = ['Peitoral','Peito','Costas','Ombros','Braços','Pernas','Abdômen','Cardio','Outros'];
  const db = getExerciseDB();
  const groups = [...new Set(db.map(ex => ex.forjaGroup || ex.group || 'Outros'))]
    .sort((a,b) => {
      const ai = order.indexOf(a), bi = order.indexOf(b);
      return (ai === -1 ? 999 : ai) - (bi === -1 ? 999 : bi) || a.localeCompare(b,'pt-BR');
    });

  const groupButtons = [
    `<button type="button" data-library-group="Todos" onclick="filterByGroup('Todos')" class="library-filter-chip ${state.activeGroupFilter === 'Todos' ? 'is-active' : ''}">Todos</button>`,
    ...groups.map(group => {
      const safe = group.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
      return `<button type="button" data-library-group="${group.replace(/"/g, '&quot;')}" onclick="filterByGroup('${safe}')" class="library-filter-chip ${state.activeGroupFilter === group ? 'is-active' : ''}">${group}</button>`;
    })
  ].join('');

  let subgroupRow = '';
  if (state.activeGroupFilter !== 'Todos') {
    const subs = [...new Set(db
      .filter(ex => (ex.forjaGroup || ex.group || 'Outros') === state.activeGroupFilter)
      .map(ex => ex.forjaSubgroup || 'Geral'))]
      .sort((a,b) => a.localeCompare(b,'pt-BR'));
    subgroupRow = `
      <div class="library-subgroup-row" aria-label="Filtrar por subgrupo">
        <button type="button" onclick="filterBySubgroup('Todos')" class="library-filter-chip library-subgroup-chip ${state.activeSubgroupFilter === 'Todos' ? 'is-active' : ''}">Todos</button>
        ${subs.map(sub => {
          const safe = sub.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
          return `<button type="button" onclick="filterBySubgroup('${safe}')" class="library-filter-chip library-subgroup-chip ${state.activeSubgroupFilter === sub ? 'is-active' : ''}">${sub}</button>`;
        }).join('')}
      </div>`;
  }

  host.innerHTML = `
    <div class="library-group-row" aria-label="Filtrar por grupo muscular">${groupButtons}</div>
    ${subgroupRow}`;
}

function filterExerciseLibrary() {
  const equipmentSelect = document.getElementById("libraryEquipmentFilter");
  if (equipmentSelect) state.activeEquipmentFilter = equipmentSelect.value;
  renderExerciseLibraryList();
}

function clearExerciseLibraryFilters() {
  state.activeGroupFilter = 'Todos';
  state.activeSubgroupFilter = 'Todos';
  state.activeEquipmentFilter = 'Todos';
  const search = document.getElementById("librarySearchInput");
  const equipment = document.getElementById("libraryEquipmentFilter");
  if (search) search.value = '';
  if (equipment) equipment.value = 'Todos';
  renderExerciseLibraryList();
}

function populateLibraryEquipmentFilter() {
  const select = document.getElementById("libraryEquipmentFilter");
  if (!select) return;
  const equipment = [...new Set(getExerciseDB().map(ex => ex.equipment).filter(Boolean))]
    .sort((a, b) => a.localeCompare(b, 'pt-BR'));
  select.innerHTML = '<option value="Todos">Todos os equipamentos</option>';
  equipment.forEach(item => {
    const option = document.createElement('option');
    option.value = item;
    option.textContent = item;
    select.appendChild(option);
  });
  select.value = state.activeEquipmentFilter || 'Todos';
}

function getLibrarySelectedCount() {
  if (state.libraryContext === 'workout') {
    return state.activeWorkout && Array.isArray(state.activeWorkout.exercises)
      ? state.activeWorkout.exercises.length : 0;
  }
  return document.querySelectorAll('#tplExerciseInputs .tpl-exercise-row').length;
}

function renderExerciseLibraryList() {
  const container = document.getElementById("libraryListContainer");
  const searchInput = document.getElementById("librarySearchInput");
  const searchTerm = searchInput ? searchInput.value.trim().toLocaleLowerCase('pt-BR') : "";
  if (!container) return;
  container.innerHTML = "";

  renderLibraryGroupNavigation();
  const db = getExerciseDB();
  const filtered = db.filter(ex => {
    const group = ex.forjaGroup || ex.group || '';
    const subgroup = ex.forjaSubgroup || 'Geral';
    const name = ex.name || '';
    const muscles = ex.muscles || '';
    const equipment = ex.equipment || '';
    const matchesGroup = (state.activeGroupFilter === 'Todos' || group === state.activeGroupFilter);
    const matchesSubgroup = (state.activeSubgroupFilter === 'Todos' || subgroup === state.activeSubgroupFilter);
    const matchesEquipment = (state.activeEquipmentFilter === 'Todos' || equipment === state.activeEquipmentFilter);
    const searchable = `${name} ${muscles} ${equipment} ${group} ${subgroup}`.toLocaleLowerCase('pt-BR');
    return matchesGroup && matchesSubgroup && matchesEquipment && searchable.includes(searchTerm);
  });

  const resultsCount = document.getElementById('libraryResultsCount');
  if (resultsCount) resultsCount.textContent = `${filtered.length} ${filtered.length === 1 ? 'movimento' : 'movimentos'}`;
  const selectedCount = document.getElementById('librarySelectedCount');
  if (selectedCount) selectedCount.textContent = getLibrarySelectedCount();

  if (filtered.length === 0) {
    container.innerHTML = `
      <div class="p-8 sm:p-12 text-center rounded-2xl border border-dashed border-slate-700/70 bg-slate-900/30">
        <div class="w-12 h-12 mx-auto mb-3 rounded-2xl bg-slate-800/80 flex items-center justify-center text-brand-lime text-xl">⌕</div>
        <p class="text-sm font-bold text-white">Nenhum movimento encontrado</p>
        <p class="text-[11px] text-slate-500 mt-1">Tente outro nome ou ajuste os filtros.</p>
        <button type="button" onclick="clearExerciseLibraryFilters()" class="mt-4 px-4 py-2 rounded-lg bg-slate-800 text-brand-lime text-[10px] font-mono font-bold">LIMPAR FILTROS</button>
      </div>`;
    return;
  }

  filtered.forEach(ex => {
    const div = document.createElement("article");
    div.className = "library-exercise-card";
    const imageSrc = ex.img || DEFAULT_FALLBACK_IMG;
    div.innerHTML = `
      <div class="flex items-stretch gap-3 p-2.5 sm:p-3">
        <button type="button" onclick="showExerciseDetail('${ex.id}')" title="Ver demonstração de ${ex.name}" class="library-exercise-image relative w-[100px] h-[112px] sm:w-[124px] sm:h-[124px] rounded-xl overflow-hidden border border-slate-700/70 flex-shrink-0 group">
          <img src="${imageSrc}" alt="Demonstração: ${ex.name}" loading="lazy" class="w-full h-full object-contain p-1.5 transition-transform duration-300 group-hover:scale-105" onerror="this.onerror=null; this.src='${DEFAULT_FALLBACK_IMG}';" />
          <span class="absolute bottom-1.5 right-1.5 w-7 h-7 rounded-lg bg-black/70 border border-white/10 text-brand-lime flex items-center justify-center backdrop-blur-sm">
            <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"></path><circle cx="12" cy="12" r="3"></circle></svg>
          </span>
        </button>
        <div class="min-w-0 flex-1 flex flex-col py-0.5">
          <div class="flex items-center gap-1.5 flex-wrap mb-1.5">
            <span class="text-[9px] font-mono text-brand-lime uppercase font-extrabold tracking-wider">${ex.forjaGroup || ex.group || 'Geral'} · ${ex.forjaSubgroup || 'Geral'}</span>
            <span class="w-1 h-1 rounded-full bg-slate-600"></span>
            <span class="text-[9px] text-slate-400 font-mono">${ex.equipment || 'Sem equipamento'}</span>
          </div>
          <h4 class="text-[13px] sm:text-sm font-extrabold text-white leading-snug">${ex.name}</h4>
          <p class="text-[10px] sm:text-[11px] text-slate-400 leading-relaxed mt-1.5 line-clamp-2">${ex.muscles || 'Músculos não informados'}</p>
          <div class="mt-auto pt-2.5 flex items-center justify-between gap-2">
            <button type="button" onclick="showExerciseDetail('${ex.id}')" class="text-[9px] font-mono font-bold text-slate-400 hover:text-brand-lime transition-colors">VER DETALHES ↗</button>
            <button type="button" onclick="selectExerciseFromLibrary('${ex.id}')" class="px-3 py-2 rounded-lg bg-brand-lime text-[#0a0d14] font-mono font-extrabold text-[10px] hover:brightness-110 active:scale-95 transition-all shadow-[0_0_14px_rgba(163,230,53,.13)] whitespace-nowrap">
              + ADICIONAR
            </button>
          </div>
        </div>
      </div>
    `;
    container.appendChild(div);
  });
}

function showExerciseDetail(exerciseId) {
  const db = getExerciseDB();
  const ex = db.find(e => e.id === exerciseId);
  if (!ex) return;

  const groupBadge = document.getElementById("detailGroupBadge");
  const nameEl = document.getElementById("detailExerciseName");
  const equipEl = document.getElementById("detailEquipment");
  const musclesEl = document.getElementById("detailMuscles");
  const tipsEl = document.getElementById("detailTips");

  if (groupBadge) groupBadge.textContent = `${ex.forjaGroup || ex.group} · ${ex.forjaSubgroup || 'Geral'}`;
  if (nameEl) nameEl.textContent = ex.name;
  if (equipEl) equipEl.textContent = "Equipamento: " + ex.equipment;
  if (musclesEl) musclesEl.textContent = ex.muscles;
  if (tipsEl) tipsEl.textContent = ex.tips;

  let detailMedia = document.getElementById("detailExerciseImg");
  if (detailMedia) {
    if (animationInterval) {
      clearInterval(animationInterval);
      animationInterval = null;
    }

    // A capa continua vindo de ex.img; quando existir ex.video, ele é usado
    // somente na visualização detalhada do exercício.
    const mediaSrc = String(ex.video || ex.img || '').trim();
    const isVideo = /\.mp4(?:[?#].*)?$/i.test(mediaSrc);

    // Mantém o mesmo espaço visual do modal e troca apenas o elemento de mídia.
    if (isVideo && detailMedia.tagName !== 'VIDEO') {
      const video = document.createElement('video');
      video.id = 'detailExerciseImg';
      video.className = detailMedia.className;
      video.style.cssText = detailMedia.style.cssText;
      video.setAttribute('aria-label', `Demonstração em vídeo: ${ex.name}`);
      detailMedia.replaceWith(video);
      detailMedia = video;
    } else if (!isVideo && detailMedia.tagName !== 'IMG') {
      const image = document.createElement('img');
      image.id = 'detailExerciseImg';
      image.className = detailMedia.className;
      image.style.cssText = detailMedia.style.cssText;
      image.alt = `Demonstração: ${ex.name}`;
      detailMedia.replaceWith(image);
      detailMedia = image;
    }

    if (isVideo) {
      detailMedia.pause();
      detailMedia.onerror = () => {
        const fallback = document.createElement('img');
        fallback.id = 'detailExerciseImg';
        fallback.className = detailMedia.className;
        fallback.style.cssText = detailMedia.style.cssText;
        fallback.alt = 'Vídeo indisponível';
        fallback.src = DEFAULT_FALLBACK_IMG;
        detailMedia.replaceWith(fallback);
      };
      detailMedia.controls = true;
      detailMedia.autoplay = true;
      detailMedia.loop = true;
      detailMedia.muted = true;
      detailMedia.playsInline = true;
      detailMedia.preload = 'metadata';
      detailMedia.src = mediaSrc;
      detailMedia.load();
      const playPromise = detailMedia.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(() => {
          // Alguns navegadores bloqueiam autoplay; os controles permitem iniciar manualmente.
        });
      }
    } else {
      detailMedia.onerror = function() {
        this.onerror = null;
        this.src = DEFAULT_FALLBACK_IMG;
      };

      // Aceita /0.jpg + /1.jpg do Free Exercise DB ou um segundo arquivo em img2.
      // GIFs continuam animados nativamente pelo navegador.
      const image1 = String(ex.img || '').trim();
      const image2 = ex.img2 || (image1 && image1.match(/\/0\.jpg(?:\?.*)?$/)
        ? image1.replace(/\/0\.jpg(\?.*)?$/, '/1.jpg$1')
        : null);

      if (image1 && image2) {
        let showSecondFrame = false;
        detailMedia.src = image1;
        animationInterval = setInterval(() => {
          showSecondFrame = !showSecondFrame;
          detailMedia.src = showSecondFrame ? image2 : image1;
        }, 900);
      } else {
        detailMedia.src = image1 || DEFAULT_FALLBACK_IMG;
      }
    }
  }

  const modalDetail = document.getElementById("modalExerciseDetail");
  if (modalDetail) modalDetail.classList.remove("hidden");
}

function closeExerciseDetailModal() {
  if (animationInterval) {
    clearInterval(animationInterval);
    animationInterval = null;
  }
  const detailMedia = document.getElementById("detailExerciseImg");
  if (detailMedia && detailMedia.tagName === 'VIDEO') {
    detailMedia.pause();
    detailMedia.removeAttribute('src');
    detailMedia.load();
  }
  const modalDetail = document.getElementById("modalExerciseDetail");
  if (modalDetail) modalDetail.classList.add("hidden");
}

function selectExerciseFromLibrary(exerciseId) {
  const db = getExerciseDB();
  const ex = db.find(e => e.id === exerciseId);
  if (!ex) return;

  if (state.libraryContext === 'workout') {
    const isCardio = ex.type === 'cardio' || ex.group === 'Cardio';
    
    state.activeWorkout.exercises.push({
      name: ex.name,
      type: isCardio ? 'cardio' : 'weight_reps',
      rest: isCardio ? 30 : 60,
      sets: isCardio 
        ? [createCardioSet({ timeMin: ex.durationMin || 20, distanceKm: 0 })]
        : [
            { weight: getLastUsedWeight(ex.name) || 20, reps: 10, completed: false },
            { weight: getLastUsedWeight(ex.name) || 20, reps: 10, completed: false },
            { weight: getLastUsedWeight(ex.name) || 20, reps: 10, completed: false }
          ]
    });
    persistActiveWorkout();
    renderActiveWorkout();
    closeExerciseLibraryModal();
  } else {
    appendExerciseRowToTemplateForm(ex.name, 3, 60, ex.type === 'cardio' || ex.group === 'Cardio');
    closeExerciseLibraryModal();
  }
}

/* -------------------------------------------------------------
   GERENCIAMENTO DE FICHAS (CRIAÇÃO, EDIÇÃO & EXCLUSÃO)
-------------------------------------------------------------- */
function appendExerciseRowToTemplateForm(name = "", sets = 3, rest = 60, cardio = null, durationMin = 20) {
  const container = document.getElementById("tplExerciseInputs");
  if (!container) return;
  const rowId = "tpl-row-" + Date.now() + Math.floor(Math.random() * 1000);
  const div = document.createElement("div");
  div.id = rowId;
  div.className = "tpl-exercise-row flex items-center gap-1.5 bg-slate-950/60 p-2 rounded-xl tactical-border";
  const matchedExercise = getExerciseDB().find(e => e.name.toLowerCase() === String(name).toLowerCase());
  const isCardio = cardio === true || (cardio === null && matchedExercise && (matchedExercise.type === 'cardio' || matchedExercise.group === 'Cardio'));
  div.dataset.exerciseType = isCardio ? 'cardio' : 'weight_reps';
  const escapedName = String(name).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

  div.innerHTML = `
    <div class="flex-1 min-w-0">
      <input type="text" list="exerciseSuggestionsList" value="${escapedName}" placeholder="Nome do exercício..." class="tpl-exercise-name w-full bg-slate-900 border border-slate-800 rounded-lg px-2 py-1.5 text-xs text-white focus:outline-none focus:border-brand-lime" onchange="updateTemplateExerciseRowType('${rowId}')" />
    </div>
    <div class="tpl-exercise-config flex items-center gap-1.5">${isCardio ? `
      <label class="flex items-center gap-1 text-[10px] text-slate-400 whitespace-nowrap">Min
        <input type="number" class="tpl-cardio-duration w-14 bg-slate-900 border border-slate-800 rounded-lg px-1.5 py-1.5 text-xs text-white text-center" value="${durationMin || 20}" min="1" max="300" title="Duração prevista em minutos" />
      </label>` : `
      <input type="number" class="tpl-strength-sets w-14 bg-slate-900 border border-slate-800 rounded-lg px-1.5 py-1.5 text-xs text-white text-center" value="${sets || 3}" min="1" max="10" title="Séries" placeholder="Séries" />
      <select title="Descanso entre séries" class="tpl-rest-select w-16 bg-slate-900 border border-slate-800 rounded-lg px-1 py-1.5 text-[11px] font-mono text-brand-lime focus:outline-none focus:border-brand-lime">
        <option value="45" ${rest == 45 ? 'selected' : ''}>45s</option>
        <option value="60" ${rest == 60 ? 'selected' : ''}>60s</option>
        <option value="90" ${rest == 90 ? 'selected' : ''}>90s</option>
        <option value="120" ${rest == 120 ? 'selected' : ''}>120s</option>
        <option value="180" ${rest == 180 ? 'selected' : ''}>180s</option>
      </select>`}
    </div>
    <button type="button" onclick="document.getElementById('${rowId}').remove()" title="Remover este exercício" class="p-1 text-slate-500 hover:text-red-400 text-sm font-bold">&times;</button>
  `;
  container.appendChild(div);
}

function updateTemplateExerciseRowType(rowId) {
  const row = document.getElementById(rowId);
  if (!row) return;
  const nameInput = row.querySelector('.tpl-exercise-name');
  const name = nameInput ? nameInput.value.trim() : '';
  const isCardio = isCardioExercise(name);
  const currentType = row.dataset.exerciseType;
  if (isCardio === (currentType === 'cardio')) return;

  const config = row.querySelector('.tpl-exercise-config');
  if (!config) return;
  if (isCardio) {
    config.innerHTML = `<label class="flex items-center gap-1 text-[10px] text-slate-400 whitespace-nowrap">Min
      <input type="number" class="tpl-cardio-duration w-14 bg-slate-900 border border-slate-800 rounded-lg px-1.5 py-1.5 text-xs text-white text-center" value="20" min="1" max="300" title="Duração prevista em minutos" />
    </label>`;
    row.dataset.exerciseType = 'cardio';
  } else {
    config.innerHTML = `<input type="number" class="tpl-strength-sets w-14 bg-slate-900 border border-slate-800 rounded-lg px-1.5 py-1.5 text-xs text-white text-center" value="3" min="1" max="10" title="Séries" placeholder="Séries" />
      <select title="Descanso entre séries" class="tpl-rest-select w-16 bg-slate-900 border border-slate-800 rounded-lg px-1 py-1.5 text-[11px] font-mono text-brand-lime focus:outline-none focus:border-brand-lime">
        <option value="45">45s</option><option value="60" selected>60s</option><option value="90">90s</option><option value="120">120s</option><option value="180">180s</option>
      </select>`;
    row.dataset.exerciseType = 'weight_reps';
  }
}
function addTplExerciseRow() {
  appendExerciseRowToTemplateForm("", 3, 60);
}

function openCreateTemplateModal() {
  state.editingTemplateId = null;
  const modalTitle = document.getElementById("tplModalTitle");
  if (modalTitle) modalTitle.textContent = "Criar Nova Ficha";

  document.getElementById("tplNameInput").value = "";
  document.getElementById("tplDivisionInput").value = "";
  document.getElementById("tplExerciseInputs").innerHTML = "";
  appendExerciseRowToTemplateForm("", 3, 60);
  document.getElementById("modalNewTemplate").classList.remove("hidden");
}

function openEditTemplateModal(templateId) {
  const tpl = state.templates.find(t => t.id === templateId);
  if (!tpl) return;

  state.editingTemplateId = templateId;
  const modalTitle = document.getElementById("tplModalTitle");
  if (modalTitle) modalTitle.textContent = "Editar Ficha";

  document.getElementById("tplNameInput").value = tpl.title || tpl.name || "";
  document.getElementById("tplDivisionInput").value = tpl.division || "A";
  document.getElementById("tplExerciseInputs").innerHTML = "";

  const exercises = tpl.exercises_config || [];
  if (exercises.length === 0) {
    appendExerciseRowToTemplateForm("", 3, 60);
  } else {
    exercises.forEach(ex => {
      appendExerciseRowToTemplateForm(ex.name, ex.sets || 3, ex.rest || 60, ex.type === 'cardio' || isCardioExercise(ex.name), ex.durationMin || 20);
    });
  }

  document.getElementById("modalNewTemplate").classList.remove("hidden");
}

function closeCreateTemplateModal() {
  state.editingTemplateId = null;
  document.getElementById("modalNewTemplate").classList.add("hidden");
}

async function saveNewTemplate() {
  const title = document.getElementById("tplNameInput").value.trim();
  const division = document.getElementById("tplDivisionInput").value.trim() || 'A';
  if (!title) {
    FORJA.notify("Dê um nome para a sua ficha!");
    return;
  }

  const exercises = [];
  const rows = document.querySelectorAll(".tpl-exercise-row");
  rows.forEach(r => {
    const nameInput = r.querySelector('.tpl-exercise-name');
    const exerciseName = nameInput ? nameInput.value.trim() : '';
    if (!exerciseName) return;

    const isCardio = r.dataset.exerciseType === 'cardio' || isCardioExercise(exerciseName);
    if (isCardio) {
      const durationInput = r.querySelector('.tpl-cardio-duration');
      exercises.push({
        name: exerciseName,
        type: 'cardio',
        durationMin: Math.max(1, parseInt(durationInput ? durationInput.value : 20, 10) || 20)
      });
    } else {
      const setsInput = r.querySelector('.tpl-strength-sets');
      const restSelect = r.querySelector('.tpl-rest-select');
      exercises.push({
        name: exerciseName,
        type: 'weight_reps',
        sets: Math.max(1, parseInt(setsInput ? setsInput.value : 3, 10) || 3),
        rest: parseInt(restSelect ? restSelect.value : 60, 10) || 60
      });
    }
  });

  if (exercises.length === 0) {
    FORJA.notify("Adicione ao menos 1 exercício na lista antes de salvar!");
    return;
  }

  const tplPayload = {
    user_id: state.user ? state.user.id : null,
    name: title,
    title: title,
    division,
    exercises_config: exercises
  };

  if (state.editingTemplateId) {
    if (supabaseClient && state.user) {
      const { error } = await supabaseClient
        .from('templates')
        .update(tplPayload)
        .eq('id', state.editingTemplateId);

      if (error) {
        FORJA.notify("Erro ao atualizar no banco: " + error.message);
        return;
      }
    }

    const index = state.templates.findIndex(t => t.id === state.editingTemplateId);
    if (index !== -1) {
      state.templates[index] = { ...state.templates[index], ...tplPayload };
    }
    FORJA.notify("Ficha atualizada com sucesso!");
  } else {
    if (supabaseClient && state.user) {
      const { data, error } = await supabaseClient.from('templates').insert([tplPayload]).select();
      if (error) {
        FORJA.notify("Erro ao salvar no banco: " + error.message);
        return;
      }
      if (data && data.length > 0) {
        tplPayload.id = data[0].id;
      }
    }
    state.templates.unshift(tplPayload);
    FORJA.notify("Ficha criada e salva com sucesso!");
  }

  closeCreateTemplateModal();
  renderTemplates();
  renderProfileStats();
  populateProgressExerciseSelect();
  populateWorkoutTemplateSelect();
}

// Persistência em lote das fichas geradas pelo FORJA Inteligente.
window.persistForjaGeneratedTemplates = async function (templates) {
  if (!Array.isArray(templates) || !templates.length) return;
  if (!state.user || !supabaseClient) {
    FORJA.notify("Entre na sua conta para salvar as fichas geradas.");
    throw new Error("Usuário não autenticado.");
  }

  const payloads = templates.map((tpl, index) => ({
    user_id: state.user.id,
    name: tpl.name,
    title: tpl.title,
    division: tpl.division || String.fromCharCode(65 + index),
    exercises_config: tpl.exercises_config
  }));

  const { data, error } = await supabaseClient
    .from("templates")
    .insert(payloads)
    .select();

  if (error) {
    FORJA.notify("Não foi possível salvar as fichas: " + error.message);
    throw error;
  }

  if (Array.isArray(data) && data.length) {
    const normalized = data.map(t => ({ ...t, title: t.title || t.name || "Sem título" }));
    state.templates = [...normalized, ...state.templates];
  } else {
    state.templates = [...payloads, ...state.templates];
  }

  renderTemplates();
  renderProfileStats();
  populateProgressExerciseSelect();
  populateWorkoutTemplateSelect();
  FORJA.notify(`${payloads.length} ${payloads.length === 1 ? "ficha criada" : "fichas criadas"} com sucesso!`);
};

async function deleteTemplate(templateId) {
  const tpl = state.templates.find(t => t.id === templateId);
  const tplName = tpl ? (tpl.title || tpl.name) : "esta ficha";

  if (!(await FORJA.confirm(`Deseja apagar a ficha "${tplName}"?`, { title: "Excluir ficha", confirmText: "EXCLUIR" }))) return;

  if (supabaseClient && state.user) {
    const { error } = await supabaseClient
      .from('templates')
      .delete()
      .eq('id', templateId);

    if (error) {
      FORJA.notify("Erro ao excluir do banco: " + error.message);
      return;
    }
  }

  state.templates = state.templates.filter(t => t.id !== templateId);
  renderTemplates();
  renderProfileStats();
  populateProgressExerciseSelect();
  populateWorkoutTemplateSelect();
}

/* -------------------------------------------------------------
   CONFIGURAÇÃO DE META SEMANAL (MODAL)
-------------------------------------------------------------- */
let tempSelectedGoal = 5;
let tempPreferredDays = [];

function openGoalModal() {
  const modal = document.getElementById("modalGoalConfig");
  if (!modal) return;
  
  tempSelectedGoal = state.weeklyGoal || 5;
  tempPreferredDays = Array.isArray(state.preferredDays) ? [...state.preferredDays] : [];

  const dayButtons = modal.querySelectorAll('.goal-days-btn');
  dayButtons.forEach(btn => {
    const val = parseInt(btn.getAttribute('data-val'));
    if (val === tempSelectedGoal) {
      btn.className = "goal-days-btn py-3 px-2 rounded-xl border border-brand-lime bg-brand-lime text-black font-mono flex flex-col items-center justify-center gap-1 shadow-md glow-lime font-bold";
      btn.querySelector('span:last-child').className = "text-[10px] text-black/80 font-bold";
    } else {
      btn.className = "goal-days-btn py-3 px-2 rounded-xl border border-slate-800 bg-slate-900 text-white font-mono flex flex-col items-center justify-center gap-1 transition-all hover:border-slate-700";
      btn.querySelector('span:last-child').className = "text-[10px] text-slate-400";
    }
  });

  const prefButtons = modal.querySelectorAll('.pref-day-btn');
  prefButtons.forEach(btn => {
    const dayIndex = parseInt(btn.getAttribute('data-day'));
    if (tempPreferredDays.includes(dayIndex)) {
      btn.className = "pref-day-btn py-2.5 rounded-xl border border-brand-lime bg-brand-lime text-black font-mono text-xs font-bold shadow-sm glow-lime";
    } else {
      btn.className = "pref-day-btn py-2.5 rounded-xl border border-slate-800 bg-slate-900 text-slate-400 font-mono text-xs font-bold transition-all";
    }
  });

  modal.classList.remove("hidden");
}

function closeGoalModal() {
  const modal = document.getElementById("modalGoalConfig");
  if (modal) modal.classList.add("hidden");
}

function selectGoalDays(goalVal) {
  tempSelectedGoal = goalVal;
  const buttons = document.querySelectorAll('.goal-days-btn');
  buttons.forEach(btn => {
    const val = parseInt(btn.getAttribute('data-val'));
    if (val === goalVal) {
      btn.className = "goal-days-btn py-3 px-2 rounded-xl border border-brand-lime bg-brand-lime text-black font-mono flex flex-col items-center justify-center gap-1 shadow-md glow-lime font-bold";
      btn.querySelector('span:last-child').className = "text-[10px] text-black/80 font-bold";
    } else {
      btn.className = "goal-days-btn py-3 px-2 rounded-xl border border-slate-800 bg-slate-900 text-white font-mono flex flex-col items-center justify-center gap-1 transition-all hover:border-slate-700";
      btn.querySelector('span:last-child').className = "text-[10px] text-slate-400";
    }
  });
}

function togglePreferredDay(dayIndex) {
  const btn = document.querySelector(`.pref-day-btn[data-day="${dayIndex}"]`);
  if (!btn) return;

  const existsIndex = tempPreferredDays.indexOf(dayIndex);
  if (existsIndex > -1) {
    tempPreferredDays.splice(existsIndex, 1);
    btn.className = "pref-day-btn py-2.5 rounded-xl border border-slate-800 bg-slate-900 text-slate-400 font-mono text-xs font-bold transition-all";
  } else {
    tempPreferredDays.push(dayIndex);
    btn.className = "pref-day-btn py-2.5 rounded-xl border border-brand-lime bg-brand-lime text-black font-mono text-xs font-bold shadow-sm glow-lime";
  }
}

async function saveUserGoal() {
  state.weeklyGoal = tempSelectedGoal;
  state.preferredDays = [...tempPreferredDays];
  closeGoalModal();

  renderProfileStats();

  if (state.user) {
    localStorage.setItem(`forja_goal_${state.user.id}`, state.weeklyGoal);
    localStorage.setItem(`forja_pref_${state.user.id}`, JSON.stringify(state.preferredDays));
  }

  if (supabaseClient && state.user) {
    const { error } = await supabaseClient
      .from('profiles')
      .upsert({ 
        id: state.user.id,
        email: state.user.email,
        weekly_goal: state.weeklyGoal,
        preferred_days: state.preferredDays
      }, { onConflict: 'id' });

    if (error) {
      console.error("Erro ao salvar meta no Supabase:", error);
      FORJA.notify("Erro ao salvar meta no banco: " + error.message);
    }
  }
}

/* -------------------------------------------------------------
   RECUPERAÇÃO AUTOMÁTICA DO TREINO EM ANDAMENTO
-------------------------------------------------------------- */
function activeWorkoutStorageKey() {
  return state.user?.id ? `forja_active_workout_${state.user.id}` : null;
}

function persistActiveWorkout() {
  const key = activeWorkoutStorageKey();
  if (!key) return;
  try {
    if (!state.activeWorkout?.exercises?.length) {
      localStorage.removeItem(key);
      return;
    }
    const nameInput = document.getElementById('activeWorkoutName');
    const dateInput = document.getElementById('activeWorkoutDate');
    const snapshot = {
      activeWorkout: JSON.parse(JSON.stringify(state.activeWorkout)),
      name: nameInput?.value || state.activeWorkout.name || 'Treino Personalizado',
      date: dateInput?.value || getLocalWorkoutDate(),
      savedAt: Date.now()
    };
    localStorage.setItem(key, JSON.stringify(snapshot));
  } catch (error) {
    console.warn('Não foi possível preservar o treino temporário:', error);
  }
}

function restoreActiveWorkout() {
  const key = activeWorkoutStorageKey();
  if (!key) return false;
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return false;
    const snapshot = JSON.parse(raw);
    if (!snapshot?.activeWorkout?.exercises?.length) {
      localStorage.removeItem(key);
      return false;
    }
    state.activeWorkout = snapshot.activeWorkout;
    const nameInput = document.getElementById('activeWorkoutName');
    const dateInput = document.getElementById('activeWorkoutDate');
    if (nameInput) nameInput.value = snapshot.name || state.activeWorkout.name || 'Treino Personalizado';
    if (dateInput) dateInput.value = snapshot.date || getLocalWorkoutDate();
    return true;
  } catch (error) {
    console.warn('Não foi possível recuperar o treino temporário:', error);
    return false;
  }
}

/* -------------------------------------------------------------
   CRONÔMETRO DE DESCANSO AUTOMÁTICO
-------------------------------------------------------------- */
function refreshRestTimerFromClock() {
  if (!state.restTimer.endAt) return;
  const widget = document.getElementById("restTimerWidget");
  const secondsDisplay = document.getElementById("restTimerSeconds");
  const circle = document.getElementById("timerProgressCircle");
  const remaining = Math.max(0, Math.ceil((state.restTimer.endAt - Date.now()) / 1000));
  state.restTimer.remaining = remaining;

  if (secondsDisplay) secondsDisplay.textContent = remaining + "s";
  if (circle) {
    const total = Math.max(1, state.restTimer.total || 1);
    circle.style.strokeDashoffset = 88 - (88 * remaining) / total;
  }
  if (remaining <= 0) {
    clearInterval(state.restTimer.intervalId);
    state.restTimer.intervalId = null;
    state.restTimer.endAt = null;
    if (secondsDisplay) secondsDisplay.textContent = "0s";
    playBeep();
    if (navigator.vibrate) navigator.vibrate([200, 100, 200]);
    if (widget) setTimeout(() => widget.classList.add("hidden"), 3000);
  }
}

function startAutoRest(seconds = 60) {
  const widget = document.getElementById("restTimerWidget");
  clearInterval(state.restTimer.intervalId);
  state.restTimer.total = Math.max(1, Number(seconds) || 60);
  state.restTimer.endAt = Date.now() + state.restTimer.total * 1000;
  state.restTimer.remaining = state.restTimer.total;
  if (widget) widget.classList.remove("hidden");
  refreshRestTimerFromClock();
  state.restTimer.intervalId = setInterval(refreshRestTimerFromClock, 250);
}

function addRestTime(seconds) {
  const extra = Number(seconds) || 0;
  if (!state.restTimer.endAt) {
    state.restTimer.total = Math.max(1, extra);
    state.restTimer.endAt = Date.now() + extra * 1000;
    const widget = document.getElementById("restTimerWidget");
    if (widget) widget.classList.remove("hidden");
    state.restTimer.intervalId = setInterval(refreshRestTimerFromClock, 250);
  } else {
    state.restTimer.endAt += extra * 1000;
    state.restTimer.total += extra;
  }
  refreshRestTimerFromClock();
}

function cancelRestTimer() {
  clearInterval(state.restTimer.intervalId);
  state.restTimer.intervalId = null;
  state.restTimer.endAt = null;
  const widget = document.getElementById("restTimerWidget");
  if (widget) widget.classList.add("hidden");
}

function playBeep() {
  try {
    const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.frequency.value = 880;
    gain.gain.value = 0.2;
    osc.start();
    setTimeout(() => { osc.stop(); audioCtx.close(); }, 350);
  } catch (e) {}
}

/* -------------------------------------------------------------
   EXECUÇÃO DO TREINO ATIVO
-------------------------------------------------------------- */
function loadTemplateIntoWorkout(templateId) {
  const tpl = state.templates.find(t => t.id === templateId);
  if (!tpl) return;

  state.activeWorkout.name = tpl.title;
  state.activeWorkout.source = "template";
  const nameInput = document.getElementById("activeWorkoutName");
  if (nameInput) nameInput.value = tpl.title;

  state.activeWorkout.exercises = tpl.exercises_config.map(ex => {
    const isCardio = ex.type === 'cardio' || isCardioExercise(ex.name);
    return {
      name: ex.name,
      type: isCardio ? 'cardio' : 'weight_reps',
      rest: ex.rest || (isCardio ? 30 : 60),
      sets: isCardio 
        ? [createCardioSet({ timeMin: ex.durationMin || 20, distanceKm: 0 })]
        : Array.from({ length: ex.sets || 3 }, () => ({
            weight: getLastUsedWeight(ex.name) || 30,
            reps: 10,
            completed: false
          }))
    };
  });

  persistActiveWorkout();
  renderActiveWorkout();
  switchTab('workout');
}

function getLastUsedWeight(exerciseName) {
  for (const wk of state.workouts) {
    if (!wk.exercises) continue;
    const found = wk.exercises.find(e => e.name === exerciseName);
    if (found && found.sets && found.sets.length > 0) {
      return found.sets[0].weight;
    }
  }
  return null;
}

function updateExerciseRest(exIdx, newRestVal) {
  state.activeWorkout.exercises[exIdx].rest = parseInt(newRestVal) || 60;
  persistActiveWorkout();
}

function addSetToExercise(exIdx) {
  const ex = state.activeWorkout.exercises[exIdx];
  if (!ex) return;

  const isCardio = isCardioExercise(ex.name) || ex.type === 'cardio';
  
  if (isCardio) {
    ex.sets.push(createCardioSet({ timeMin: 10, distanceKm: 1.0 }));
  } else {
    const lastSet = ex.sets.length > 0 ? ex.sets[ex.sets.length - 1] : null;
    const defaultWeight = lastSet ? lastSet.weight : (getLastUsedWeight(ex.name) || 20);
    const defaultReps = lastSet ? lastSet.reps : 10;

    ex.sets.push({ weight: defaultWeight, reps: defaultReps, completed: false });
  }

  persistActiveWorkout();
  renderActiveWorkout();
}

function renderActiveWorkout() {
  persistActiveWorkout();
  const list = document.getElementById("activeExercisesList");
  if (!list) return;
  list.innerHTML = "";

  if (state.activeWorkout.exercises.length === 0) {
    list.innerHTML = `<div class="p-8 text-center text-xs font-mono text-slate-500 border border-dashed border-slate-800 rounded-xl">Selecione uma ficha acima ou abra o Arsenal para adicionar exercícios.</div>`;
    return;
  }

  state.activeWorkout.exercises.forEach((ex, exIdx) => {
    const isCardio = isCardioExercise(ex.name) || ex.type === 'cardio';
    const maxPrevWeight = getMaxHistoricalWeight(ex.name);

    const div = document.createElement("div");
    div.className = "bg-[#111620] rounded-xl p-3.5 tactical-border space-y-3 relative overflow-hidden";
    
    div.innerHTML = `
      <div class="flex justify-between items-center">
        <div class="flex items-center gap-2">
          <h4 class="text-sm font-display font-bold text-white">${ex.name}</h4>
          <button type="button" onclick="inspectExerciseByName('${ex.name}')" title="Ver postura" class="text-xs bg-slate-900 border border-slate-800 px-1.5 py-0.5 rounded text-slate-400 hover:text-white">👁️</button>
        </div>
        <div class="flex items-center gap-2">
          <span class="text-[10px] font-mono text-slate-400">Descanso:</span>
          <select onchange="updateExerciseRest(${exIdx}, this.value)" class="bg-slate-900 border border-slate-800 rounded px-1.5 py-0.5 text-[10px] font-mono text-brand-lime">
            <option value="45" ${ex.rest == 45 ? 'selected' : ''}>45s</option>
            <option value="60" ${ex.rest == 60 ? 'selected' : ''}>60s</option>
            <option value="90" ${ex.rest == 90 ? 'selected' : ''}>90s</option>
            <option value="120" ${ex.rest == 120 ? 'selected' : ''}>120s</option>
          </select>
          <button type="button" onclick="removeActiveExercise(${exIdx})" class="text-slate-500 hover:text-red-400 font-bold text-sm">&times;</button>
        </div>
      </div>
      ${isCardio ? '<div class="text-[10px] font-mono text-brand-lime">Registro cardiovascular • acompanhe tempo, distância e intensidade</div>' : `<div class="text-[10px] font-mono text-slate-500">Recorde histórico: <span class="text-white font-bold">${maxPrevWeight} kg</span></div>`}
      <div class="space-y-2 pt-1">
        ${ex.sets.map((set, setIdx) => {
          if (isCardio) {
            const speed = calculateCardioSpeed(set);
            return `
              <div class="bg-slate-950/50 p-3 rounded-lg border border-slate-800/80 space-y-2">
                <div class="flex items-center justify-between">
                  <span class="text-[10px] font-mono text-slate-500">CARDIO • ETAPA #${setIdx + 1}</span>
                  <button type="button" onclick="toggleSetComplete(${exIdx}, ${setIdx})" class="px-3 py-1 rounded-lg text-xs font-mono font-bold ${set.completed ? 'bg-brand-lime text-black' : 'bg-slate-800 text-slate-400'}">${set.completed ? 'FEITO' : 'CONCLUIR'}</button>
                </div>
                <div class="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <label class="text-[9px] text-slate-500">MINUTOS<input type="number" min="0" value="${set.timeMin ?? 0}" oninput="updateCardioSet(${exIdx}, ${setIdx}, 'timeMin', this.value)" class="mt-1 w-full bg-slate-900 border border-slate-800 rounded px-2 py-2 text-xs text-white text-center" /></label>
                  <label class="text-[9px] text-slate-500">SEGUNDOS<input type="number" min="0" max="59" value="${set.timeSec ?? 0}" oninput="updateCardioSet(${exIdx}, ${setIdx}, 'timeSec', this.value)" class="mt-1 w-full bg-slate-900 border border-slate-800 rounded px-2 py-2 text-xs text-white text-center" /></label>
                  <label class="text-[9px] text-slate-500">DISTÂNCIA (KM)<input type="number" min="0" step="0.01" value="${set.distanceKm ?? 0}" oninput="updateCardioSet(${exIdx}, ${setIdx}, 'distanceKm', this.value)" class="mt-1 w-full bg-slate-900 border border-slate-800 rounded px-2 py-2 text-xs text-white text-center" /></label>
                  <label class="text-[9px] text-slate-500">VEL. MÉDIA<input type="text" value="${speed.toFixed(2)} km/h" readonly data-cardio-speed="${exIdx}-${setIdx}" class="mt-1 w-full bg-slate-900/70 border border-slate-800 rounded px-2 py-2 text-xs text-brand-lime text-center" /></label>
                  <label class="text-[9px] text-slate-500">CALORIAS (KCAL)<input type="number" min="0" value="${set.calories ?? 0}" oninput="updateCardioSet(${exIdx}, ${setIdx}, 'calories', this.value)" class="mt-1 w-full bg-slate-900 border border-slate-800 rounded px-2 py-2 text-xs text-white text-center" /></label>
                  <label class="text-[9px] text-slate-500">INTENSIDADE<select oninput="updateCardioSet(${exIdx}, ${setIdx}, 'intensity', this.value)" class="mt-1 w-full bg-slate-900 border border-slate-800 rounded px-2 py-2 text-xs text-white"><option value="leve" ${set.intensity === 'leve' ? 'selected' : ''}>Leve</option><option value="moderada" ${!set.intensity || set.intensity === 'moderada' ? 'selected' : ''}>Moderada</option><option value="alta" ${set.intensity === 'alta' ? 'selected' : ''}>Alta</option><option value="máxima" ${set.intensity === 'máxima' ? 'selected' : ''}>Máxima</option></select></label>
                  <label class="text-[9px] text-slate-500">RESISTÊNCIA (OPC.)<input type="number" min="0" step="1" value="${set.resistanceLevel ?? ''}" oninput="updateCardioSet(${exIdx}, ${setIdx}, 'resistanceLevel', this.value)" placeholder="Nível" class="mt-1 w-full bg-slate-900 border border-slate-800 rounded px-2 py-2 text-xs text-white text-center" /></label>
                </div>
              </div>
            `;
          } else {
            const e1rm = calculate1RM(set.weight, set.reps);
            return `
              <div class="flex items-center gap-2 bg-slate-950/50 p-2 rounded-lg border border-slate-800/80">
                <span class="text-[10px] font-mono text-slate-500 w-6">#${setIdx + 1}</span>
                <div class="flex-1 grid grid-cols-2 gap-2">
                  <div class="relative">
                    <input type="number" value="${set.weight}" oninput="updateWeightRepsSet(${exIdx}, ${setIdx}, 'weight', this.value)" class="w-full bg-slate-900 border border-slate-800 rounded px-2 py-1 text-xs text-white text-center font-mono" />
                    <span class="absolute right-2 top-1.5 text-[9px] text-slate-500">kg</span>
                  </div>
                  <div class="relative">
                    <input type="number" value="${set.reps}" oninput="updateWeightRepsSet(${exIdx}, ${setIdx}, 'reps', this.value)" class="w-full bg-slate-900 border border-slate-800 rounded px-2 py-1 text-xs text-white text-center font-mono" />
                    <span class="absolute right-2 top-1.5 text-[9px] text-slate-500">reps</span>
                  </div>
                </div>
                <div class="text-right w-12 hidden sm:block">
                  <span class="text-[9px] font-mono text-slate-500 block">1RM</span>
                  <span class="text-[10px] font-mono text-brand-lime font-bold">${e1rm}</span>
                </div>
                <button type="button" onclick="toggleSetComplete(${exIdx}, ${setIdx})" class="px-3 py-1 rounded-lg text-xs font-mono font-bold ${set.completed ? 'bg-brand-lime text-black shadow-lg glow-lime' : 'bg-slate-800 text-slate-400 hover:text-white'}">
                  ${set.completed ? 'FEITO' : 'OK'}
                </button>
              </div>
            `;
          }
        }).join('')}
      </div>
      <div class="flex justify-between pt-1">
        <button type="button" onclick="addSetToExercise(${exIdx})" class="text-[10px] font-mono text-brand-lime hover:underline">+ Adicionar Série</button>
        <button type="button" onclick="removeActiveExercise(${exIdx})" class="text-[10px] font-mono text-red-400 hover:underline">Remover Exercício</button>
      </div>
    `;
    list.appendChild(div);
  });
}

function inspectExerciseByName(name) {
  const db = getExerciseDB();
  const found = db.find(e => e.name.toLowerCase() === name.toLowerCase());
  if (found) {
    showExerciseDetail(found.id);
  } else {
    FORJA.notify(`Detalhes não encontrados para: ${name}`);
  }
}

function removeActiveExercise(exIdx) {
  state.activeWorkout.exercises.splice(exIdx, 1);
  persistActiveWorkout();
  renderActiveWorkout();
}

function updateWeightRepsSet(exIdx, setIdx, field, val) {
  state.activeWorkout.exercises[exIdx].sets[setIdx][field] = parseFloat(val) || 0;
  persistActiveWorkout();
}

function updateCardioSet(exIdx, setIdx, field, val) {
  const set = state.activeWorkout.exercises[exIdx].sets[setIdx];
  if (field === 'intensity') set[field] = val;
  else if (field === 'resistanceLevel') set[field] = val === '' ? '' : (parseFloat(val) || 0);
  else set[field] = parseFloat(val) || 0;
  set.avgSpeedKmh = calculateCardioSpeed(set);
  const speedDisplay = document.querySelector(`[data-cardio-speed="${exIdx}-${setIdx}"]`);
  if (speedDisplay) speedDisplay.value = `${set.avgSpeedKmh.toFixed(2)} km/h`;
  persistActiveWorkout();
}

function toggleSetComplete(exIdx, setIdx) {
  const set = state.activeWorkout.exercises[exIdx].sets[setIdx];
  set.completed = !set.completed;
  
  if (set.completed) {
    const restTime = state.activeWorkout.exercises[exIdx].rest || 60;
    startAutoRest(restTime);
  }
  persistActiveWorkout();
  renderActiveWorkout();
}

function getLocalWorkoutDate() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}

function formatWorkoutDate(dateValue) {
  if (!dateValue) return "Data não informada";
  const parts = String(dateValue).slice(0, 10).split("-");
  return parts.length === 3 ? `${parts[2]}/${parts[1]}/${parts[0]}` : String(dateValue);
}

async function finishActiveWorkout() {
  if (!state.activeWorkout.exercises.length) {
    FORJA.notify("Adicione pelo menos um exercício antes de concluir o treino!");
    return;
  }
  const currentName = document.getElementById("activeWorkoutName")?.value.trim() || "Treino Personalizado";
  const isTemplate = state.activeWorkout.source === "template";
  if (isTemplate) return saveFinishedActiveWorkout(currentName);
  openFinishWorkoutNameModal(currentName);
}

function suggestWorkoutName() {
  const db = getExerciseDB();
  const groups = [];
  state.activeWorkout.exercises.forEach(ex => {
    const found = db.find(item => String(item.name).toLowerCase() === String(ex.name).toLowerCase());
    const group = found?.group || (isCardioExercise(ex.name) ? "Cardio" : "Treino personalizado");
    if (!groups.includes(group)) groups.push(group);
  });
  if (!groups.length) return "Treino Personalizado";
  return groups.length <= 2 ? `Treino de ${groups.join(" e ")}` : `Treino de ${groups.slice(0, 2).join(" e ")} + outros`;
}

function openFinishWorkoutNameModal(currentName) {
  document.getElementById('finishWorkoutNameModal')?.remove();
  const suggested = currentName && currentName !== 'Treino Personalizado' ? currentName : suggestWorkoutName();
  const modal = document.createElement('div');
  modal.id = 'finishWorkoutNameModal';
  modal.className = 'fixed inset-0 z-[10020] grid place-items-center bg-black/80 p-4 backdrop-blur-sm';
  modal.innerHTML = `<section class="w-full max-w-md rounded-2xl border border-brand-lime/30 bg-[#111a25] p-5 shadow-2xl"><p class="text-[10px] font-mono font-bold tracking-[.2em] text-brand-lime">FORJA • FINALIZAÇÃO</p><h2 class="mt-2 text-xl font-black text-white">Dê um nome ao seu treino</h2><p class="mt-1 text-xs text-slate-400">Personalize o registro que aparecerá no seu histórico.</p><label class="mt-5 block text-[10px] font-bold uppercase tracking-wider text-slate-400">Nome da sessão</label><input id="finishWorkoutNameInput" maxlength="70" class="mt-2 w-full rounded-xl border border-slate-700 bg-slate-950 p-3 text-sm text-white outline-none focus:border-brand-lime" value="${escapeEvaluationText(suggested)}"><div class="mt-5 grid grid-cols-2 gap-2"><button id="finishWorkoutSkip" class="rounded-lg border border-slate-700 px-3 py-3 text-[10px] font-bold text-slate-300">SEM ALTERAR</button><button id="finishWorkoutSave" class="rounded-lg bg-brand-lime px-3 py-3 text-[10px] font-black text-black">SALVAR TREINO</button></div></section>`;
  document.body.appendChild(modal);
  const input = modal.querySelector('#finishWorkoutNameInput'); input.focus(); input.select();
  modal.querySelector('#finishWorkoutSave').onclick = () => { const name = input.value.trim() || 'Treino Personalizado'; modal.remove(); saveFinishedActiveWorkout(name); };
  modal.querySelector('#finishWorkoutSkip').onclick = () => { modal.remove(); saveFinishedActiveWorkout('Treino Personalizado'); };
}

async function saveFinishedActiveWorkout(workoutName) {
  let totalVolume = 0;
  state.activeWorkout.exercises.forEach(ex => (ex.sets || []).forEach(set => {
    if (set.completed && set.weight && set.reps) totalVolume += Number(set.weight) * Number(set.reps);
  }));
  const workoutPayload = {
    user_id: state.user ? state.user.id : null,
    name: workoutName || 'Treino Personalizado',
    date: document.getElementById('activeWorkoutDate')?.value || getLocalWorkoutDate(),
    total_volume_kg: totalVolume,
    exercises: JSON.parse(JSON.stringify(state.activeWorkout.exercises))
  };
  if (supabaseClient && state.user) {
    const { data, error } = await supabaseClient.from('workouts').insert([workoutPayload]).select().single();
    if (error) { FORJA.notify('Erro ao salvar treino no banco: ' + error.message); return; }
    state.workouts.push(data || workoutPayload);
  } else state.workouts.push(workoutPayload);
  const draftKey = activeWorkoutStorageKey();
  if (draftKey) localStorage.removeItem(draftKey);
  cancelRestTimer();
  addXP(150, 'Treino Concluído');
  FORJA.notify(`🔥 ${workoutPayload.name} salvo com sucesso!\nVolume total: ${totalVolume} kg\n+150 XP acumulados!`);
  state.activeWorkout = { name: 'Treino Personalizado', exercises: [] };
  const nameInput = document.getElementById('activeWorkoutName'); if (nameInput) nameInput.value = 'Treino Personalizado';
  const workoutDateInput = document.getElementById('activeWorkoutDate'); if (workoutDateInput) workoutDateInput.value = getLocalWorkoutDate();
  renderAll(); switchTab('home');
  // Oferece o compartilhamento somente depois que o treino foi salvo com sucesso.
  setTimeout(() => openForjaWorkoutShare(workoutPayload), 250);
}

/* -------------------------------------------------------------
   CARTÃO DE CONQUISTA FORJA — compartilhamento de treino
   A imagem é processada localmente; nenhuma foto é enviada ao servidor.
-------------------------------------------------------------- */
let forjaShareWorkout = null;
let forjaSharePhoto = null;
let forjaSharePhotoUrl = null;
let forjaShareCanvas = null;
let forjaSharePhotoZoom = 1;
let forjaSharePhotoFilter = 55;
let forjaSharePhotoOffsetX = 0;
let forjaSharePhotoOffsetY = 0;
let forjaSharePhotoDrag = null;

function getForjaWorkoutShareStats(workout) {
  const exercises = Array.isArray(workout?.exercises) ? workout.exercises : [];
  let completedSets = 0;
  let completedExercises = 0;
  let volume = 0;
  let cardioDurationSeconds = 0;
  let cardioDistanceKm = 0;
  let cardioCalories = 0;
  let cardioSteps = 0;
  let strengthExercises = 0;
  let cardioExercises = 0;
  let completedStrengthExercises = 0;
  let completedCardioExercises = 0;

  exercises.forEach(ex => {
    const isCardio = ex?.type === 'cardio' || isCardioExercise(ex?.name || '');
    if (isCardio) cardioExercises++; else strengthExercises++;
    let exerciseHasCompletedSet = false;
    (Array.isArray(ex.sets) ? ex.sets : []).forEach(set => {
      if (!set.completed) return;
      exerciseHasCompletedSet = true;
      if (isCardio) {
        const minutes = Number(set.timeMin) || 0;
        const seconds = Number(set.timeSec) || 0;
        cardioDurationSeconds += (minutes * 60) + seconds;
        cardioDistanceKm += Number(set.distanceKm) || 0;
        cardioCalories += Number(set.calories) || 0;
        cardioSteps++;
      } else {
        completedSets++;
        const weight = Number(set.weight) || 0;
        const reps = Number(set.reps) || 0;
        if (weight > 0 && reps > 0) volume += weight * reps;
      }
    });
    if (exerciseHasCompletedSet) {
      completedExercises++;
      if (isCardio) completedCardioExercises++; else completedStrengthExercises++;
    }
  });

  const hasCardio = cardioExercises > 0;
  const hasStrength = strengthExercises > 0;
  const activityType = hasCardio && hasStrength ? 'mixed' : (hasCardio ? 'cardio' : 'strength');
  const cardioAverageSpeedKmh = cardioDurationSeconds > 0
    ? cardioDistanceKm / (cardioDurationSeconds / 3600)
    : 0;
  const cardioPaceMinKm = cardioDistanceKm > 0 && cardioDurationSeconds > 0
    ? (cardioDurationSeconds / 60) / cardioDistanceKm
    : 0;
  return {
    activityType, completedExercises, completedStrengthExercises, completedCardioExercises, completedSets, volume,
    cardioDurationSeconds, cardioDistanceKm, cardioCalories, cardioSteps,
    cardioAverageSpeedKmh, cardioPaceMinKm
  };
}

function formatForjaShareDuration(totalSeconds) {
  const seconds = Math.max(0, Math.round(Number(totalSeconds) || 0));
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const remainder = seconds % 60;
  return hours > 0
    ? `${hours}h ${String(minutes).padStart(2, '0')}min`
    : `${minutes}min ${String(remainder).padStart(2, '0')}s`;
}

function formatForjaShareMetric(value, digits = 1) {
  return Number(value) > 0 ? Number(value).toLocaleString('pt-BR', { minimumFractionDigits: digits, maximumFractionDigits: digits }) : '—';
}

function openForjaWorkoutShare(workout) {
  document.getElementById('forjaWorkoutShareModal')?.remove();
  forjaShareWorkout = JSON.parse(JSON.stringify(workout || {}));
  forjaSharePhoto = null;
  if (forjaSharePhotoUrl) URL.revokeObjectURL(forjaSharePhotoUrl);
  forjaSharePhotoUrl = null;
  const modal = document.createElement('div');
  modal.id = 'forjaWorkoutShareModal';
  modal.className = 'fixed inset-0 z-[10050] overflow-y-auto bg-black/85 p-3 backdrop-blur-sm';
  modal.innerHTML = `
    <section class="mx-auto my-3 w-full max-w-lg overflow-hidden rounded-2xl border border-slate-700 bg-[#101419] shadow-2xl">
      <header class="flex items-center justify-between border-b border-white/10 px-4 py-3">
        <div><p class="text-[9px] font-mono tracking-[.22em] text-brand-lime">FORJA · CONQUISTA</p><h2 class="mt-1 text-lg font-bold text-white">Compartilhe seu treino</h2></div>
        <button type="button" id="forjaShareClose" class="h-9 w-9 rounded-full border border-slate-700 text-xl text-slate-400" aria-label="Fechar">×</button>
      </header>
      <div class="space-y-3 p-4">
        <p class="text-xs leading-relaxed text-slate-400">Transforme esse resultado em um cartão FORJA para compartilhar.</p>
        <div class="grid grid-cols-2 gap-2" role="group" aria-label="Escolha o tipo de cartão">
          <button type="button" id="forjaShareWithPhoto" aria-pressed="false" class="min-h-[58px] rounded-xl border border-slate-700 bg-slate-900 px-3 py-3 text-[10px] font-bold tracking-wider text-slate-300 transition-all duration-200 hover:border-brand-lime/70 hover:text-white focus:outline-none focus:ring-2 focus:ring-brand-lime/60">
            <span class="block text-base leading-none">＋</span><span class="mt-1 block">ADICIONAR FOTO</span>
          </button>
          <button type="button" id="forjaShareWithoutPhoto" aria-pressed="true" class="min-h-[58px] rounded-xl border border-brand-lime bg-brand-lime/10 px-3 py-3 text-[10px] font-bold tracking-wider text-brand-lime transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-brand-lime/60">
            <span class="block text-base leading-none">◈</span><span class="mt-1 block">SEM FOTO</span>
          </button>
        </div>
        <p id="forjaShareModeHint" class="text-center text-[10px] text-slate-500">Cartão sem fotografia selecionado.</p>
        <input id="forjaSharePhotoInput" type="file" accept="image/*" class="hidden">
        <p id="forjaSharePhotoHint" class="hidden text-[10px] leading-relaxed text-slate-400">Arraste a foto na prévia para posicioná-la. Use o controle para aproximar ou afastar.</p>
        <div class="mx-auto w-full max-w-[270px] overflow-hidden rounded-xl border border-slate-700 bg-black">
          <canvas id="forjaWorkoutShareCanvas" width="1080" height="1920" class="block h-auto w-full touch-none" style="touch-action:none;cursor:grab"></canvas>
        </div>
        <div id="forjaSharePhotoControls" class="hidden space-y-1 rounded-lg border border-slate-800 bg-slate-900/60 p-3">
          <div class="flex items-center justify-between"><label for="forjaSharePhotoZoom" class="text-[10px] font-bold tracking-wider text-slate-300">ZOOM DA FOTO</label><span id="forjaSharePhotoZoomValue" class="text-[10px] font-mono text-brand-lime">100%</span></div>
          <input id="forjaSharePhotoZoom" type="range" min="100" max="250" step="1" value="100" class="w-full accent-lime-400">
          <div class="flex justify-between text-[9px] text-slate-600"><span>AFASTAR</span><span>APROXIMAR</span></div>
          <div class="mt-3 flex items-center justify-between"><label for="forjaSharePhotoFilter" class="text-[10px] font-bold tracking-wider text-slate-300">FILTRO FORJA</label><span id="forjaSharePhotoFilterValue" class="text-[10px] font-mono text-brand-lime">55%</span></div>
          <input id="forjaSharePhotoFilter" type="range" min="0" max="100" step="1" value="55" class="w-full accent-lime-400">
          <div class="flex justify-between text-[9px] text-slate-600"><span>NATURAL</span><span>GRAFITE</span></div>
          <button type="button" id="forjaSharePhotoReset" class="mt-2 text-[10px] font-bold text-brand-lime">REPOSICIONAR FOTO</button>
        </div>
        <p class="text-center text-[10px] text-slate-500">Prévia vertical · Stories 9:16</p>
        <div class="grid grid-cols-2 gap-2">
          <button type="button" id="forjaShareCancel" class="rounded-xl border border-slate-700 py-3 text-[10px] font-bold text-slate-300">FECHAR</button>
          <button type="button" id="forjaShareDownload" class="rounded-xl bg-brand-lime py-3 text-[10px] font-black text-black">SALVAR CARTÃO</button>
        </div>
        <button type="button" id="forjaShareNative" class="w-full rounded-xl border border-brand-lime/30 py-3 text-[10px] font-bold text-brand-lime">COMPARTILHAR</button>
        <p class="text-center text-[9px] leading-relaxed text-slate-600">Sua fotografia é processada no próprio aparelho e não é enviada ao FORJA.</p>
      </div>
    </section>`;
  document.body.appendChild(modal);
  const withPhotoButton = modal.querySelector('#forjaShareWithPhoto');
  const withoutPhotoButton = modal.querySelector('#forjaShareWithoutPhoto');
  const modeHint = modal.querySelector('#forjaShareModeHint');
  const setShareMode = (hasPhoto) => {
    withPhotoButton.setAttribute('aria-pressed', String(hasPhoto));
    withoutPhotoButton.setAttribute('aria-pressed', String(!hasPhoto));
    withPhotoButton.className = `min-h-[58px] rounded-xl border px-3 py-3 text-[10px] font-bold tracking-wider transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-brand-lime/60 ${hasPhoto ? 'border-brand-lime bg-brand-lime/10 text-brand-lime shadow-[0_0_18px_rgba(163,230,53,.10)]' : 'border-slate-700 bg-slate-900 text-slate-300 hover:border-brand-lime/70 hover:text-white'}`;
    withoutPhotoButton.className = `min-h-[58px] rounded-xl border px-3 py-3 text-[10px] font-bold tracking-wider transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-brand-lime/60 ${!hasPhoto ? 'border-brand-lime bg-brand-lime/10 text-brand-lime shadow-[0_0_18px_rgba(163,230,53,.10)]' : 'border-slate-700 bg-slate-900 text-slate-300 hover:border-brand-lime/70 hover:text-white'}`;
    modeHint.textContent = hasPhoto ? 'Foto selecionada. Ajuste o enquadramento e o filtro abaixo.' : 'Cartão sem fotografia selecionado.';
  };
  forjaShareCanvas = modal.querySelector('#forjaWorkoutShareCanvas');
  drawForjaWorkoutShareCard();
  const photoCanvas = modal.querySelector('#forjaWorkoutShareCanvas');
  const zoomInput = modal.querySelector('#forjaSharePhotoZoom');
  const zoomValue = modal.querySelector('#forjaSharePhotoZoomValue');
  const filterInput = modal.querySelector('#forjaSharePhotoFilter');
  const filterValue = modal.querySelector('#forjaSharePhotoFilterValue');
  const resetPhotoPosition = () => {
    forjaSharePhotoZoom = 1; forjaSharePhotoOffsetX = 0; forjaSharePhotoOffsetY = 0;
    zoomInput.value = '100'; zoomValue.textContent = '100%';
    drawForjaWorkoutShareCard();
  };
  photoCanvas.addEventListener('pointerdown', event => {
    if (!forjaSharePhoto) return;
    photoCanvas.setPointerCapture(event.pointerId);
    forjaSharePhotoDrag = { pointerId: event.pointerId, x: event.clientX, y: event.clientY, offsetX: forjaSharePhotoOffsetX, offsetY: forjaSharePhotoOffsetY };
    photoCanvas.style.cursor = 'grabbing';
  });
  photoCanvas.addEventListener('pointermove', event => {
    if (!forjaSharePhotoDrag || forjaSharePhotoDrag.pointerId !== event.pointerId) return;
    const rect = photoCanvas.getBoundingClientRect();
    const factor = 540 / rect.width;
    forjaSharePhotoOffsetX = forjaSharePhotoDrag.offsetX + (event.clientX - forjaSharePhotoDrag.x) * factor;
    forjaSharePhotoOffsetY = forjaSharePhotoDrag.offsetY + (event.clientY - forjaSharePhotoDrag.y) * factor;
    drawForjaWorkoutShareCard();
  });
  const endPhotoDrag = () => { forjaSharePhotoDrag = null; photoCanvas.style.cursor = 'grab'; };
  photoCanvas.addEventListener('pointerup', endPhotoDrag);
  photoCanvas.addEventListener('pointercancel', endPhotoDrag);
  zoomInput.oninput = () => {
    forjaSharePhotoZoom = Number(zoomInput.value) / 100;
    zoomValue.textContent = `${zoomInput.value}%`;
    drawForjaWorkoutShareCard();
  };
  filterInput.oninput = () => {
    forjaSharePhotoFilter = Number(filterInput.value);
    filterValue.textContent = `${filterInput.value}%`;
    drawForjaWorkoutShareCard();
  };
  modal.querySelector('#forjaSharePhotoReset').onclick = resetPhotoPosition;
  const close = () => { modal.remove(); if (forjaSharePhotoUrl) URL.revokeObjectURL(forjaSharePhotoUrl); forjaSharePhotoUrl = null; forjaSharePhoto = null; forjaShareWorkout = null; };
  modal.querySelector('#forjaShareClose').onclick = close;
  modal.querySelector('#forjaShareCancel').onclick = close;
  modal.querySelector('#forjaShareWithoutPhoto').onclick = () => { setShareMode(false); forjaSharePhoto = null; if (forjaSharePhotoUrl) URL.revokeObjectURL(forjaSharePhotoUrl); forjaSharePhotoUrl = null; forjaSharePhotoZoom = 1; forjaSharePhotoOffsetX = 0; forjaSharePhotoOffsetY = 0; forjaSharePhotoFilter = 55; filterInput.value = '55'; filterValue.textContent = '55%'; modal.querySelector('#forjaSharePhotoHint').classList.add('hidden'); modal.querySelector('#forjaSharePhotoControls').classList.add('hidden'); drawForjaWorkoutShareCard(); };
  modal.querySelector('#forjaShareWithPhoto').onclick = () => { setShareMode(true); modal.querySelector('#forjaSharePhotoInput').click(); };
  modal.querySelector('#forjaSharePhotoInput').onchange = async event => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) { FORJA.notify('Selecione uma imagem válida.', {type:'warning'}); return; }
    if (file.size > 15 * 1024 * 1024) { FORJA.notify('Escolha uma foto de até 15 MB.', {type:'warning'}); return; }
    try {
      const image = new Image();
      const objectUrl = URL.createObjectURL(file);
      image.onload = () => {
        if (forjaSharePhotoUrl) URL.revokeObjectURL(forjaSharePhotoUrl);
        forjaSharePhotoUrl = objectUrl;
        forjaSharePhoto = image;
        forjaSharePhotoZoom = 1; forjaSharePhotoOffsetX = 0; forjaSharePhotoOffsetY = 0; forjaSharePhotoFilter = 55;
        zoomInput.value = '100'; zoomValue.textContent = '100%'; filterInput.value = '55'; filterValue.textContent = '55%';
        setShareMode(true);
        modal.querySelector('#forjaSharePhotoHint').classList.remove('hidden');
        modal.querySelector('#forjaSharePhotoControls').classList.remove('hidden');
        drawForjaWorkoutShareCard();
      };
      image.onerror = () => { URL.revokeObjectURL(objectUrl); FORJA.notify('Não foi possível abrir essa fotografia.', {type:'error'}); };
      image.src = objectUrl;
    } catch (err) { FORJA.notify('Não foi possível carregar a fotografia.', {type:'error'}); }
  };
  modal.querySelector('#forjaShareDownload').onclick = downloadForjaWorkoutShare;
  modal.querySelector('#forjaShareNative').onclick = shareForjaWorkoutCard;
}

let forjaShareLogoImage = null;
let forjaShareLogoPromise = null;

// Carrega a logo em modo CORS antes de desenhá-la no Canvas.
// Isso mantém o Canvas exportável (toBlob) mesmo em hospedagens com políticas de origem.
function loadForjaShareLogo() {
  if (forjaShareLogoImage?.complete && forjaShareLogoImage.naturalWidth) return Promise.resolve(forjaShareLogoImage);
  if (forjaShareLogoPromise) return forjaShareLogoPromise;
  forjaShareLogoPromise = new Promise(resolve => {
    const candidates = ['assets/icons/LOGO-FORJA-512.png', 'assets/icons/LOGO-FORJA.svg'];
    const tryLoad = index => {
      if (index >= candidates.length) { forjaShareLogoImage = null; resolve(null); return; }
      const logo = new Image();
      logo.onload = () => { forjaShareLogoImage = logo; resolve(logo); };
      logo.onerror = () => tryLoad(index + 1);
      // Caminho relativo à página do app, mantendo compatibilidade com GitHub Pages.
      logo.src = new URL(candidates[index], document.baseURI).href;
    };
    tryLoad(0);
  }).finally(() => { forjaShareLogoPromise = null; });
  return forjaShareLogoPromise;
}

function drawForjaWorkoutShareCard() {
  const canvas = forjaShareCanvas || document.getElementById('forjaWorkoutShareCanvas');
  if (!canvas || !forjaShareWorkout) return;
  const ctx = canvas.getContext('2d');
  canvas.width = 1080; canvas.height = 1920;
  ctx.setTransform(2, 0, 0, 2, 0, 0);
  const W = 540, H = 960, lime = '#a3e635';
  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = '#07090b'; ctx.fillRect(0, 0, W, H);

  if (forjaSharePhoto) {
    const image = forjaSharePhoto;
    const scale = Math.max(W / image.naturalWidth, H / image.naturalHeight) * forjaSharePhotoZoom;
    const drawW = image.naturalWidth * scale, drawH = image.naturalHeight * scale;
    const maxOffsetX = Math.max(0, (drawW - W) / 2), maxOffsetY = Math.max(0, (drawH - H) / 2);
    forjaSharePhotoOffsetX = Math.max(-maxOffsetX, Math.min(maxOffsetX, forjaSharePhotoOffsetX));
    forjaSharePhotoOffsetY = Math.max(-maxOffsetY, Math.min(maxOffsetY, forjaSharePhotoOffsetY));
    const drawX = (W - drawW) / 2 + forjaSharePhotoOffsetX;
    const drawY = (H - drawH) / 2 + forjaSharePhotoOffsetY;
    const intensity = forjaSharePhotoFilter / 100;
    // Intensidade máxima mais profunda, sem remover totalmente as cores da foto.
    const saturation = 1 - (intensity * .42);
    const brightness = 1 - (intensity * .34);
    const contrast = 1 + (intensity * .18);
    ctx.save();
    ctx.filter = `saturate(${saturation}) brightness(${brightness}) contrast(${contrast})`;
    ctx.drawImage(image, drawX, drawY, drawW, drawH);
    ctx.restore();
    // Camada grafite progressiva: preserva as cores e integra a foto à identidade FORJA.
    const topAlpha = .16 + (intensity * .48);
    const middleAlpha = .10 + (intensity * .42);
    const bottomAlpha = .26 + (intensity * .58);
    const shade = ctx.createLinearGradient(0, 0, 0, H);
    shade.addColorStop(0, `rgba(3,5,6,${topAlpha})`);
    shade.addColorStop(.48, `rgba(3,5,6,${middleAlpha})`);
    shade.addColorStop(1, `rgba(3,5,6,${bottomAlpha})`);
    ctx.fillStyle = shade; ctx.fillRect(0, 0, W, H);
  }

  // Moldura dupla e cantos técnicos, seguindo a proposta original.
  ctx.strokeStyle = 'rgba(220,225,228,.34)'; ctx.lineWidth = 1; ctx.strokeRect(9, 9, W - 18, H - 18);
  ctx.strokeStyle = lime; ctx.lineWidth = 1.5; ctx.strokeRect(22, 22, W - 44, H - 44);
  ctx.lineWidth = 2.2; ctx.beginPath();
  ctx.moveTo(22, 112); ctx.lineTo(22, 48); ctx.quadraticCurveTo(22, 22, 48, 22); ctx.lineTo(112, 22);
  ctx.moveTo(W - 112, 22); ctx.lineTo(W - 48, 22); ctx.quadraticCurveTo(W - 22, 22, W - 22, 48); ctx.lineTo(W - 22, 112);
  ctx.moveTo(22, H - 112); ctx.lineTo(22, H - 48); ctx.quadraticCurveTo(22, H - 22, 48, H - 22); ctx.lineTo(112, H - 22);
  ctx.moveTo(W - 112, H - 22); ctx.lineTo(W - 48, H - 22); ctx.quadraticCurveTo(W - 22, H - 22, W - 22, H - 48); ctx.lineTo(W - 22, H - 112); ctx.stroke();

  const stats = getForjaWorkoutShareStats(forjaShareWorkout);
  const date = formatWorkoutDate(forjaShareWorkout.date || getLocalWorkoutDate());
  const phrase = getDailyMotivationPhrase(state.user?.id);
  const workoutName = String(forjaShareWorkout.name || 'TREINO CONCLUÍDO').toUpperCase();

  // Símbolo oficial no topo, centralizado como na referência.
  const logo = forjaShareLogoImage;
  if (logo?.complete && logo.naturalWidth) {
    ctx.save();
    ctx.shadowColor = 'rgba(163,230,53,.28)'; ctx.shadowBlur = 18;
    ctx.drawImage(logo, 238, 36, 64, 64);
    ctx.restore();
  } else {
    loadForjaShareLogo().then(() => { if (forjaShareCanvas === canvas) drawForjaWorkoutShareCard(); });
  }

  ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#f8fafc'; ctx.font = '300 37px Arial, sans-serif'; ctx.fillText('F O R J A', W / 2, 145);
  ctx.fillStyle = '#d4d4d8'; ctx.font = '11px Arial, sans-serif'; ctx.fillText('H I G H   P E R F O R M A N C E', W / 2, 169);
  ctx.fillStyle = '#a1a1aa'; ctx.font = '11px Arial, sans-serif'; ctx.fillText(date.toUpperCase(), W / 2, 198);

  ctx.strokeStyle = lime; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(55, 235); ctx.lineTo(112, 235); ctx.moveTo(W - 112, 235); ctx.lineTo(W - 55, 235); ctx.stroke();
  const cardHeading = stats.activityType === 'cardio' ? 'CARDIO CONCLUÍDO' : (stats.activityType === 'mixed' ? 'TREINO MISTO CONCLUÍDO' : 'TREINO CONCLUÍDO');
  ctx.fillStyle = '#f8fafc'; ctx.font = `bold ${stats.activityType === 'mixed' ? 15 : 17}px Arial, sans-serif`; ctx.fillText(cardHeading, W / 2, 241);
  ctx.fillStyle = '#a1a1aa'; ctx.font = '11px Arial, sans-serif';
  const title = workoutName.length > 35 ? workoutName.slice(0, 34) + '…' : workoutName;
  ctx.fillText(title, W / 2, 275);

  const drawMetric = (value, label, x, y, valueSize = 34) => {
    ctx.fillStyle = '#f8fafc'; ctx.font = `bold ${valueSize}px Arial, sans-serif`; ctx.fillText(String(value), x, y);
    ctx.fillStyle = '#d4d4d8'; ctx.font = '10px Arial, sans-serif'; ctx.fillText(label, x, y + 25);
  };

  if (stats.activityType === 'cardio') {
    // Cardio usa somente métricas próprias: distância, duração, ritmo/velocidade e calorias.
    const duration = formatForjaShareDuration(stats.cardioDurationSeconds);
    const distance = stats.cardioDistanceKm > 0 ? `${formatForjaShareMetric(stats.cardioDistanceKm, 2)} km` : '—';
    const calories = stats.cardioCalories > 0 ? `${Math.round(stats.cardioCalories).toLocaleString('pt-BR')} kcal` : '—';
    const isRunning = (forjaShareWorkout.exercises || []).some(ex => /corrida|esteira|running/i.test(String(ex.name || '')));
    const paceOrSpeed = stats.cardioPaceMinKm > 0 && isRunning
      ? `${Math.floor(stats.cardioPaceMinKm)}:${String(Math.round((stats.cardioPaceMinKm % 1) * 60)).padStart(2, '0')} min/km`
      : (stats.cardioAverageSpeedKmh > 0 ? `${formatForjaShareMetric(stats.cardioAverageSpeedKmh, 1)} km/h` : '—');
    drawMetric(distance, 'DISTÂNCIA', 105, 370, 31);
    drawMetric(duration, 'DURAÇÃO', 270, 370, duration.length > 9 ? 25 : 31);
    drawMetric(calories, 'CALORIAS', 435, 370, 31);
    ctx.strokeStyle = lime; ctx.lineWidth = 1.2; ctx.beginPath();
    ctx.moveTo(188, 336); ctx.lineTo(188, 412); ctx.moveTo(352, 336); ctx.lineTo(352, 412); ctx.stroke();
    ctx.fillStyle = lime; ctx.font = 'bold 13px Arial, sans-serif'; ctx.fillText(isRunning ? 'RITMO MÉDIO' : 'VELOCIDADE MÉDIA', W / 2, 465);
    ctx.fillStyle = '#f8fafc'; ctx.font = 'bold 25px Arial, sans-serif'; ctx.fillText(paceOrSpeed, W / 2, 500);
  } else if (stats.activityType === 'mixed') {
    // Treino misto mantém os dois conjuntos de métricas em blocos separados.
    ctx.fillStyle = lime; ctx.font = 'bold 12px Arial, sans-serif'; ctx.fillText('MUSCULAÇÃO', W / 2, 330);
    drawMetric(String(stats.completedStrengthExercises), 'EXERCÍCIOS', 105, 375, 29);
    drawMetric(String(stats.completedSets), 'SÉRIES', 270, 375, 29);
    drawMetric(`${Math.round(stats.volume).toLocaleString('pt-BR')} kg`, 'VOLUME', 435, 375, 27);
    ctx.strokeStyle = 'rgba(220,225,228,.45)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(82, 430); ctx.lineTo(W - 82, 430); ctx.stroke();
    ctx.fillStyle = lime; ctx.font = 'bold 12px Arial, sans-serif'; ctx.fillText('CARDIO', W / 2, 465);
    const mixedDuration = formatForjaShareDuration(stats.cardioDurationSeconds);
    drawMetric(stats.cardioDistanceKm > 0 ? `${formatForjaShareMetric(stats.cardioDistanceKm, 2)} km` : '—', 'DISTÂNCIA', 105, 510, 24);
    drawMetric(mixedDuration, 'DURAÇÃO', 270, 510, mixedDuration.length > 9 ? 21 : 24);
    drawMetric(stats.cardioCalories > 0 ? `${Math.round(stats.cardioCalories)} kcal` : '—', 'CALORIAS', 435, 510, 24);
  } else {
    const baseY = 370;
    ctx.fillStyle = '#f8fafc'; ctx.font = 'bold 39px Arial, sans-serif';
    ctx.fillText(String(stats.completedExercises), 105, baseY);
    ctx.fillText(String(stats.completedSets), 270, baseY);
    ctx.fillText(stats.volume.toLocaleString('pt-BR'), 435, baseY);
    ctx.fillStyle = '#d4d4d8'; ctx.font = '11px Arial, sans-serif';
    ctx.fillText('EXERCÍCIOS', 105, baseY + 27); ctx.fillText('SÉRIES', 270, baseY + 27); ctx.fillText('kg VOLUME', 435, baseY + 27);
    ctx.strokeStyle = lime; ctx.lineWidth = 1.2; ctx.beginPath();
    ctx.moveTo(188, baseY - 34); ctx.lineTo(188, baseY + 42); ctx.moveTo(352, baseY - 34); ctx.lineTo(352, baseY + 42); ctx.stroke();
  }

  // Destaque central de conquista: nome do treino, sem inventar recordes pessoais.
  ctx.fillStyle = lime; ctx.font = 'bold 18px Arial, sans-serif'; ctx.fillText('SESSÃO FINALIZADA', W / 2, 600);
  ctx.fillStyle = '#d4d4d8'; ctx.font = '12px Arial, sans-serif'; ctx.fillText('MAIS UM PASSO NA SUA EVOLUÇÃO', W / 2, 628);
  ctx.strokeStyle = 'rgba(220,225,228,.55)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(82, 590); ctx.lineTo(W - 82, 590); ctx.stroke();

  ctx.fillStyle = '#f8fafc'; ctx.font = '11px Arial, sans-serif';
  ctx.textAlign = 'center';
  const phraseLines = wrapCanvasText(ctx, phrase, W / 2, 715, W - 144, 22, 3);
  ctx.fillStyle = '#a1a1aa'; ctx.font = '11px Arial, sans-serif'; ctx.fillText(getProfileDisplayName().toUpperCase().slice(0, 34), W / 2, 815);
  
  ctx.fillStyle = lime; ctx.font = '10px Arial, sans-serif'; ctx.fillText('F O R J A . A P P', W / 2, 910);
  ctx.textAlign = 'start';
}

function wrapCanvasText(ctx, text, x, y, maxWidth, lineHeight, maxLines = 3) {
  const words = String(text || '').split(/\s+/);
  let line = '', lines = [];
  words.forEach(word => {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) { lines.push(line); line = word; }
    else line = test;
  });
  if (line) lines.push(line);
  lines.slice(0, maxLines).forEach((item, index) => ctx.fillText(item, x, y + index * lineHeight));
  return Math.min(lines.length, maxLines);
}

async function getForjaWorkoutShareBlob() {
  const canvas = forjaShareCanvas || document.getElementById('forjaWorkoutShareCanvas');
  if (!canvas) throw new Error('Cartão indisponível.');

  // Aguarda a logo terminar de carregar antes da exportação. Assim, ela não é
  // desenhada depois do clique nem deixa o Canvas em estado inconsistente.
  await loadForjaShareLogo();
  if (forjaShareCanvas === canvas && forjaShareWorkout) drawForjaWorkoutShareCard();

  return new Promise((resolve, reject) => {
    try {
      canvas.toBlob(blob => {
        if (blob) resolve(blob);
        else reject(new Error('Não foi possível gerar a imagem. Tente novamente.'));
      }, 'image/png');
    } catch (error) {
      console.error('Falha ao exportar cartão FORJA:', error);
      reject(new Error('O navegador bloqueou a exportação do cartão. Atualize a página e tente novamente.'));
    }
  });
}

async function downloadForjaWorkoutShare() {
  try {
    const blob = await getForjaWorkoutShareBlob();
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a'); link.href = url; link.download = 'FORJA-conquista.png';
    document.body.appendChild(link); link.click(); link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
    FORJA.notify('Cartão FORJA preparado para salvar!');
  } catch (err) { FORJA.notify(err.message || 'Não foi possível salvar o cartão.', {type:'error'}); }
}

async function shareForjaWorkoutCard() {
  try {
    const blob = await getForjaWorkoutShareBlob();
    const file = new File([blob], 'FORJA-conquista.png', {type:'image/png'});
    if (navigator.share && (!navigator.canShare || navigator.canShare({files:[file]}))) {
      await navigator.share({files:[file], title:'Minha conquista FORJA', text:'Treino concluído!'});
    } else {
      await downloadForjaWorkoutShare();
      FORJA.notify('Imagem salva. Agora você pode publicá-la nos Stories.');
    }
  } catch (err) {
    if (err.name !== 'AbortError') FORJA.notify('Não foi possível abrir o compartilhamento. Tente salvar a imagem.', {type:'warning'});
  }
}

window.openForjaWorkoutShare = openForjaWorkoutShare;
window.drawForjaWorkoutShareCard = drawForjaWorkoutShareCard;

function openForjaWorkoutShareFromHistory(workoutIndex) {
  const workout = state.workouts[Number(workoutIndex)];
  if (!workout) {
    FORJA.notify('Não foi possível localizar este treino no histórico.', { type: 'warning' });
    return;
  }
  openForjaWorkoutShare(workout);
}

function openWorkoutEditor(workoutId) {
  const workout = state.workouts.find(item => String(item.id || '') === String(workoutId));
  if (!workout) { FORJA.notify('Não foi possível localizar este registro para edição.'); return; }
  editingWorkoutId = workoutId;
  editingWorkoutDraft = JSON.parse(JSON.stringify(workout));
  renderWorkoutEditorModal();
}

function renderWorkoutEditorModal() {
  document.getElementById('editWorkoutModal')?.remove();
  const draft = editingWorkoutDraft;
  const modal = document.createElement('div'); modal.id = 'editWorkoutModal';
  modal.className = 'fixed inset-0 z-[10020] overflow-y-auto bg-black/85 p-3 backdrop-blur-sm';
  const exerciseHtml = (draft.exercises || []).map((ex, ei) => {
    const cardio = ex.type === 'cardio' || isCardioExercise(ex.name);
    const sets = (ex.sets || []).map((set, si) => `<div class="grid grid-cols-2 sm:grid-cols-5 gap-2 rounded-lg bg-slate-950 p-2" data-set-row="${ei}-${si}">${cardio ? `<label class="text-[9px] text-slate-400">Min<input data-field="timeMin" type="number" min="0" value="${Number(set.timeMin||0)}" class="mt-1 w-full rounded bg-slate-900 p-2 text-white"></label><label class="text-[9px] text-slate-400">Seg<input data-field="timeSec" type="number" min="0" value="${Number(set.timeSec||0)}" class="mt-1 w-full rounded bg-slate-900 p-2 text-white"></label><label class="text-[9px] text-slate-400">Km<input data-field="distanceKm" type="number" step="0.01" min="0" value="${Number(set.distanceKm||0)}" class="mt-1 w-full rounded bg-slate-900 p-2 text-white"></label><label class="text-[9px] text-slate-400">Kcal<input data-field="calories" type="number" min="0" value="${Number(set.calories||0)}" class="mt-1 w-full rounded bg-slate-900 p-2 text-white"></label>` : `<label class="text-[9px] text-slate-400">Carga (kg)<input data-field="weight" type="number" step="0.5" min="0" value="${Number(set.weight||0)}" class="mt-1 w-full rounded bg-slate-900 p-2 text-white"></label><label class="text-[9px] text-slate-400">Repetições<input data-field="reps" type="number" min="0" value="${Number(set.reps||0)}" class="mt-1 w-full rounded bg-slate-900 p-2 text-white"></label>`}<label class="flex items-center gap-2 text-[9px] text-slate-300"><input data-field="completed" type="checkbox" ${set.completed?'checked':''}> Concluída</label><button type="button" onclick="removeWorkoutDraftSet(${ei},${si})" class="text-[9px] text-rose-400">REMOVER SÉRIE</button></div>`).join('');
    return `<article class="rounded-xl border border-slate-800 bg-slate-900/70 p-3" data-exercise-index="${ei}"><div class="flex items-center justify-between gap-2"><input data-ex-name value="${escapeEvaluationText(ex.name||'')}" class="min-w-0 flex-1 rounded bg-slate-950 p-2 text-sm font-bold text-white"><button type="button" onclick="removeWorkoutDraftExercise(${ei})" class="text-[9px] font-bold text-rose-400">EXCLUIR</button></div><div class="mt-2 space-y-2">${sets}</div><button type="button" onclick="addWorkoutDraftSet(${ei})" class="mt-2 text-[9px] font-bold text-brand-lime">+ ADICIONAR SÉRIE</button></article>`;
  }).join('');
  modal.innerHTML = `<div class="mx-auto my-4 w-full max-w-2xl rounded-2xl border border-brand-lime/25 bg-[#111a25] p-4 shadow-2xl sm:p-5"><div class="flex items-start justify-between"><div><p class="text-[10px] font-mono font-bold tracking-[.2em] text-brand-lime">FORJA • HISTÓRICO</p><h2 class="mt-1 text-xl font-black text-white">Editar treino realizado</h2></div><button onclick="closeWorkoutEditor()" class="text-2xl text-slate-400">×</button></div><div class="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2"><label class="text-[10px] font-bold uppercase text-slate-400">Nome<input id="editWorkoutName" maxlength="70" value="${escapeEvaluationText(draft.name||'')}" class="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 p-3 text-sm text-white"></label><label class="text-[10px] font-bold uppercase text-slate-400">Data<input id="editWorkoutDate" type="date" value="${String(draft.date||'').slice(0,10)}" class="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 p-3 text-sm text-white"></label></div><div id="editWorkoutExercises" class="mt-4 space-y-3">${exerciseHtml || '<p class="text-xs text-slate-500">Nenhum exercício neste registro.</p>'}</div><div class="mt-4 rounded-xl border border-dashed border-slate-700 p-3"><label class="text-[10px] font-bold uppercase text-slate-400">Adicionar exercício do Arsenal</label><div class="mt-2 flex gap-2"><input id="editWorkoutAddExercise" list="exerciseSuggestionsList" placeholder="Digite o nome do exercício" class="min-w-0 flex-1 rounded-lg bg-slate-950 p-2.5 text-sm text-white"><button onclick="addWorkoutDraftExercise()" class="rounded-lg bg-brand-lime px-3 text-[10px] font-black text-black">ADICIONAR</button></div></div><div class="mt-5 grid grid-cols-2 gap-2"><button onclick="closeWorkoutEditor()" class="rounded-lg border border-slate-700 py-3 text-[10px] font-bold text-slate-300">CANCELAR</button><button onclick="saveWorkoutEditor()" class="rounded-lg bg-brand-lime py-3 text-[10px] font-black text-black">SALVAR ALTERAÇÕES</button></div></div>`;
  document.body.appendChild(modal);
}

async function deleteWorkoutRecord(workoutId) {
  const workout = (state.workouts || []).find(item => String(item.id || '') === String(workoutId));
  if (!workout) {
    FORJA.notify('Não foi possível localizar este registro para exclusão.', { type: 'warning' });
    return;
  }

  const workoutName = workout.name || 'Treino realizado';
  if (!(await FORJA.confirm(`Deseja excluir o registro "${workoutName}"? Esta ação não poderá ser desfeita.`, {
    title: 'Excluir treino',
    confirmText: 'EXCLUIR'
  }))) return;

  if (supabaseClient && state.user && workout.id) {
    const { error } = await supabaseClient
      .from('workouts')
      .delete()
      .eq('id', workout.id)
      .eq('user_id', state.user.id);

    if (error) {
      console.error('Erro ao excluir registro de treino:', error);
      FORJA.notify('Não foi possível excluir o treino: ' + error.message, { type: 'warning' });
      return;
    }
  }

  state.workouts = (state.workouts || []).filter(item => String(item.id || '') !== String(workoutId));
  state.xp = state.workouts.length * 150;
  if (editingWorkoutId && String(editingWorkoutId) === String(workoutId)) closeWorkoutEditor();
  renderAll();
  FORJA.notify('Registro de treino excluído com sucesso.');
}

function closeWorkoutEditor() { document.getElementById('editWorkoutModal')?.remove(); editingWorkoutId = null; editingWorkoutDraft = null; }
function syncWorkoutEditorFields() {
  const modal = document.getElementById('editWorkoutModal'); if (!modal || !editingWorkoutDraft) return;
  const name = modal.querySelector('#editWorkoutName'); const date = modal.querySelector('#editWorkoutDate');
  if (name) editingWorkoutDraft.name = name.value; if (date) editingWorkoutDraft.date = date.value;
  modal.querySelectorAll('[data-exercise-index]').forEach(card => { const ei = Number(card.dataset.exerciseIndex); const ex = editingWorkoutDraft.exercises[ei]; if (!ex) return;
    const exName = card.querySelector('[data-ex-name]'); if (exName) ex.name = exName.value;
    card.querySelectorAll('[data-set-row]').forEach(row => { const setIndex = Number(row.dataset.setRow.split('-')[1]); const set = ex.sets[setIndex]; if (!set) return; row.querySelectorAll('[data-field]').forEach(input => { const field = input.dataset.field; set[field] = field === 'completed' ? input.checked : (input.value === '' ? 0 : Number(input.value)); }); });
  });
}
function removeWorkoutDraftExercise(index) { syncWorkoutEditorFields(); editingWorkoutDraft.exercises.splice(index,1); renderWorkoutEditorModal(); }
function addWorkoutDraftExercise() {
  syncWorkoutEditorFields();
  const input = document.getElementById('editWorkoutAddExercise'); const name = input?.value.trim(); if (!name) return;
  const db = getExerciseDB(); const found = db.find(ex => ex.name.toLowerCase() === name.toLowerCase());
  const cardio = isCardioExercise(name) || found?.type === 'cardio';
  editingWorkoutDraft.exercises.push({ name: found?.name || name, type: cardio ? 'cardio' : 'weight_reps', sets: [cardio ? createCardioSet({timeMin:10}) : {weight:0,reps:0,completed:false}] });
  renderWorkoutEditorModal();
}
function addWorkoutDraftSet(index) {
  syncWorkoutEditorFields();
  const ex = editingWorkoutDraft.exercises[index]; const cardio = ex.type === 'cardio' || isCardioExercise(ex.name);
  ex.sets = ex.sets || []; ex.sets.push(cardio ? createCardioSet({timeMin:10}) : {weight:0,reps:0,completed:false}); renderWorkoutEditorModal();
}
function removeWorkoutDraftSet(exIndex,setIndex) { syncWorkoutEditorFields(); editingWorkoutDraft.exercises[exIndex].sets.splice(setIndex,1); renderWorkoutEditorModal(); }

async function saveWorkoutEditor() {
  const modal = document.getElementById('editWorkoutModal');
  editingWorkoutDraft.name = document.getElementById('editWorkoutName').value.trim() || 'Treino realizado';
  editingWorkoutDraft.date = document.getElementById('editWorkoutDate').value || editingWorkoutDraft.date;
  modal.querySelectorAll('[data-exercise-index]').forEach(card => {
    const ei = Number(card.dataset.exerciseIndex); const ex = editingWorkoutDraft.exercises[ei];
    ex.name = card.querySelector('[data-ex-name]').value.trim() || ex.name;
    card.querySelectorAll('[data-set-row]').forEach(row => {
      const [_, setIndex] = row.dataset.setRow.split('-').map(Number); const set = ex.sets[setIndex];
      row.querySelectorAll('[data-field]').forEach(input => { const field = input.dataset.field; set[field] = field === 'completed' ? input.checked : (input.value === '' ? 0 : Number(input.value)); });
    });
  });
  editingWorkoutDraft.total_volume_kg = (editingWorkoutDraft.exercises||[]).reduce((total,ex) => total + (ex.sets||[]).reduce((sum,set) => sum + (set.completed && set.weight && set.reps ? Number(set.weight)*Number(set.reps) : 0),0),0);
  const original = state.workouts.find(w => String(w.id||'') === String(editingWorkoutId));
  if (supabaseClient && state.user && original?.id) {
    const payload = { name: editingWorkoutDraft.name, date: editingWorkoutDraft.date, exercises: editingWorkoutDraft.exercises, total_volume_kg: editingWorkoutDraft.total_volume_kg };
    const { data, error } = await supabaseClient.from('workouts').update(payload).eq('id', original.id).eq('user_id', state.user.id).select().single();
    if (error) { FORJA.notify('Não foi possível atualizar o treino: ' + error.message); return; }
    Object.assign(original, data || payload);
  } else if (original) Object.assign(original, editingWorkoutDraft);
  closeWorkoutEditor(); renderAll(); FORJA.notify('Registro de treino atualizado com sucesso!');
}

// Ações chamadas pelos botões renderizados dinamicamente no histórico/editor.
window.openWorkoutEditor = openWorkoutEditor;
window.openForjaWorkoutShareFromHistory = openForjaWorkoutShareFromHistory;
window.deleteWorkoutRecord = deleteWorkoutRecord;
window.closeWorkoutEditor = closeWorkoutEditor;
window.saveWorkoutEditor = saveWorkoutEditor;
window.addWorkoutDraftExercise = addWorkoutDraftExercise;
window.removeWorkoutDraftExercise = removeWorkoutDraftExercise;
window.addWorkoutDraftSet = addWorkoutDraftSet;
window.removeWorkoutDraftSet = removeWorkoutDraftSet;

/* -------------------------------------------------------------
   GRÁFICO DE EVOLUÇÃO E PROGRESSO DE CARGAS
-------------------------------------------------------------- */
function setProgressMetricMode(mode) {
  state.metricMode = mode;
  const btnMax = document.getElementById("btnMetricMaxWeight");
  const btn1RM = document.getElementById("btnMetric1RM");

  if (mode === 'maxWeight') {
    if (btnMax) btnMax.className = "px-3 py-1.5 rounded-lg text-xs font-mono font-bold bg-brand-lime text-black";
    if (btn1RM) btn1RM.className = "px-3 py-1.5 rounded-lg text-xs font-mono font-bold bg-slate-900 text-slate-400";
  } else {
    if (btn1RM) btn1RM.className = "px-3 py-1.5 rounded-lg text-xs font-mono font-bold bg-brand-lime text-black";
    if (btnMax) btnMax.className = "px-3 py-1.5 rounded-lg text-xs font-mono font-bold bg-slate-900 text-slate-400";
  }
  updateProgressChart();
}

/* -------------------------------------------------------------
   PAINEL DE EVOLUÇÃO & PERFORMANCE PROFISSIONAL (FORJA)
-------------------------------------------------------------- */
function switchProgressTab(subTab) {
  const subTabs = ['overview', 'loads', 'prs', 'analysis', 'weekly-report'];
  subTabs.forEach(t => {
    const el = document.getElementById(`progSub-${t}`);
    const btn = document.getElementById(`progTabBtn-${t}`);
    if (el) {
      if (t === subTab) el.classList.remove('hidden');
      else el.classList.add('hidden');
    }
    if (btn) {
      if (t === subTab) {
        btn.className = "py-2 font-bold rounded-lg bg-brand-lime text-black transition-all";
      } else {
        btn.className = "py-2 font-bold rounded-lg text-slate-400 hover:text-white transition-all";
      }
    }
  });

  if (subTab === 'overview') renderOverviewProgressStats();
  if (subTab === 'loads') updateProgressChart();
  if (subTab === 'prs') renderPersonalRecords();
  if (subTab === 'analysis') renderMuscleVolumeAnalysis();
  if (subTab === 'weekly-report') renderWeeklyReport();
}

function renderOverviewProgressStats() {
  const monthlyVolEl = document.getElementById("progOverviewMonthlyVolume");
  const totalSesEl = document.getElementById("progOverviewTotalSessions");
  const avgVolEl = document.getElementById("progAvgVolumePerWorkout");
  const topExEl = document.getElementById("progTopExerciseName");
  const consistencyEl = document.getElementById("progConsistencyRate");

  let totalVol = 0;
  let validWorkoutsCount = state.workouts.length;
  
  const now = new Date();
  const currentMonth = now.getMonth();
  const currentYear = now.getFullYear();

  let monthlyVol = 0;
  const exerciseCounts = {};

  state.workouts.forEach(w => {
    const vol = w.total_volume_kg || 0;
    totalVol += vol;

    if (w.date) {
      const wDate = new Date(w.date + 'T00:00:00');
      if (wDate.getMonth() === currentMonth && wDate.getFullYear() === currentYear) {
        monthlyVol += vol;
      }
    }

    if (w.exercises) {
      w.exercises.forEach(e => {
        if (e.name) {
          exerciseCounts[e.name] = (exerciseCounts[e.name] || 0) + 1;
        }
      });
    }
  });

  if (monthlyVolEl) monthlyVolEl.textContent = monthlyVol.toLocaleString('pt-BR') + " kg";
  if (totalSesEl) totalSesEl.textContent = validWorkoutsCount;
  if (avgVolEl) avgVolEl.textContent = validWorkoutsCount > 0 ? Math.round(totalVol / validWorkoutsCount).toLocaleString('pt-BR') + " kg" : "0 kg";

  let topEx = "Nenhum";
  let maxCount = 0;
  for (const [exName, count] of Object.entries(exerciseCounts)) {
    if (count > maxCount) {
      maxCount = count;
      topEx = exName;
    }
  }
  if (topExEl) topExEl.textContent = topEx;

  const weeklyGoal = state.weeklyGoal || 5;
  const consistencyRate = Math.min(Math.round((validWorkoutsCount / (weeklyGoal * 4)) * 100), 100);
  if (consistencyEl) consistencyEl.textContent = consistencyRate + "%";
}

function setProgressPeriod(period) {
  state.progressPeriod = period;
  ['7D', '1M', '3M', '1A', 'ALL'].forEach(p => {
    const btn = document.getElementById(`btnPeriod-${p}`);
    if (btn) {
      if (p === period) {
        btn.className = "px-2 py-0.5 rounded bg-brand-lime text-black font-bold";
      } else {
        btn.className = "px-2 py-0.5 rounded bg-slate-900 border border-slate-800 text-slate-400 hover:text-white";
      }
    }
  });
  updateProgressChart();
}

function updateProgressChart() {
  const select = document.getElementById("progressExerciseSelect");
  const canvas = document.getElementById("progressChartCanvas");
  const cardioNotice = document.getElementById("cardioMetricNotice");
  const weightControls = document.getElementById("weightMetricControls");
  const cardioMetric = document.getElementById("cardioMetricSelect");
  if (!select || !canvas) return;

  const selectedExercise = select.value;
  const ctx = canvas.getContext("2d");
  if (window.myProgressChart instanceof Chart) window.myProgressChart.destroy();
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  if (!selectedExercise) return;

  const isCardio = isCardioExercise(selectedExercise);
  if (cardioNotice) cardioNotice.classList.toggle('hidden', !isCardio);
  if (weightControls) weightControls.classList.toggle('hidden', isCardio);
  const cardioKey = cardioMetric ? cardioMetric.value : 'distanceKm';
  const metricConfig = {
    distanceKm: { label: 'Distância (km)', read: s => parseFloat(s.distanceKm) || 0 },
    duration: { label: 'Duração (min)', read: s => (parseFloat(s.timeMin) || 0) + ((parseFloat(s.timeSec) || 0) / 60) },
    calories: { label: 'Calorias (kcal)', read: s => parseFloat(s.calories) || 0 },
    avgSpeedKmh: { label: 'Velocidade média (km/h)', read: s => parseFloat(s.avgSpeedKmh) || calculateCardioSpeed(s) }
  };
  const chosenMetric = metricConfig[cardioKey] || metricConfig.distanceKm;
  const dataPoints = [];
  const now = new Date();
  let cutoffDate = null;
  if (state.progressPeriod === '7D') { cutoffDate = new Date(); cutoffDate.setDate(now.getDate() - 7); }
  else if (state.progressPeriod === '1M') { cutoffDate = new Date(); cutoffDate.setMonth(now.getMonth() - 1); }
  else if (state.progressPeriod === '3M') { cutoffDate = new Date(); cutoffDate.setMonth(now.getMonth() - 3); }
  else if (state.progressPeriod === '1A') { cutoffDate = new Date(); cutoffDate.setFullYear(now.getFullYear() - 1); }

  state.workouts.forEach(w => {
    if (!w.exercises || (cutoffDate && w.date && new Date(w.date + 'T00:00:00') < cutoffDate)) return;
    w.exercises.forEach(e => {
      if (!e.name || e.name.toLowerCase() !== selectedExercise.toLowerCase()) return;
      let metricVal = 0;
      const completedSets = (e.sets || []).filter(set => set.completed);
      if (isCardio) {
        if (cardioKey === 'avgSpeedKmh') {
          const totalDistance = completedSets.reduce((sum, set) => sum + (parseFloat(set.distanceKm) || 0), 0);
          const totalMinutes = completedSets.reduce((sum, set) => sum + (parseFloat(set.timeMin) || 0) + ((parseFloat(set.timeSec) || 0) / 60), 0);
          metricVal = totalMinutes > 0 ? totalDistance / (totalMinutes / 60) : 0;
        } else {
          metricVal = completedSets.reduce((sum, set) => sum + chosenMetric.read(set), 0);
        }
      } else {
        completedSets.forEach(set => {
          const value = state.metricMode === 'maxWeight' ? (parseFloat(set.weight) || 0) : calculate1RM(set.weight, set.reps);
          if (value > metricVal) metricVal = value;
        });
      }
      if (metricVal > 0) dataPoints.push({ date: w.date || 'Recente', value: Number(metricVal.toFixed(2)) });
    });
  });

  if (!dataPoints.length) return;
  const label = isCardio ? chosenMetric.label : (state.metricMode === 'maxWeight' ? 'Carga máxima (kg)' : '1RM estimado (kg)');
  window.myProgressChart = new Chart(ctx, {
    type: 'line',
    data: { labels: dataPoints.map(d => d.date), datasets: [{ label: `${selectedExercise} • ${label}`, data: dataPoints.map(d => d.value), borderColor: '#a3e635', backgroundColor: 'rgba(163, 230, 53, 0.1)', borderWidth: 2, fill: true, tension: 0.3 }] },
    options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false }, tooltip: { callbacks: { label: context => `${context.parsed.y} ${isCardio ? (cardioKey === 'distanceKm' ? 'km' : cardioKey === 'duration' ? 'min' : cardioKey === 'calories' ? 'kcal' : 'km/h') : 'kg'}` } } }, scales: { x: { ticks: { color: '#94a3b8', font: { family: 'monospace', size: 10 } }, grid: { color: '#1e293b' } }, y: { beginAtZero: true, ticks: { color: '#94a3b8', font: { family: 'monospace', size: 10 } }, grid: { color: '#1e293b' } } } }
  });
}

function renderPersonalRecords() {
  const container = document.getElementById("personalRecordsList");
  if (!container) return;
  container.innerHTML = "";

  const prMap = {};
  const today = new Date();

  state.workouts.forEach(w => {
    if (!w.exercises) return;
    w.exercises.forEach(e => {
      if (!e.name) return;
      if (isCardioExercise(e.name)) return;

      let maxW = 0;
      let max1RM = 0;
      e.sets.forEach(s => {
        if (s.completed) {
          const wVal = parseFloat(s.weight) || 0;
          const rmVal = calculate1RM(s.weight, s.reps);
          if (wVal > maxW) maxW = wVal;
          if (rmVal > max1RM) max1RM = rmVal;
        }
      });

      if (maxW > 0) {
        const isNew = !prMap[e.name] || maxW > prMap[e.name].maxWeight;
        if (isNew) {
          // Verifica se foi batido nos últimos 14 dias para exibir selo "Novo PR"
          let isRecent = false;
          if (w.date) {
            const wDate = new Date(w.date + 'T00:00:00');
            const diffDays = (today - wDate) / (1000 * 60 * 60 * 24);
            if (diffDays <= 14) isRecent = true;
          }

          prMap[e.name] = {
            name: e.name,
            maxWeight: maxW,
            estimated1RM: max1RM,
            date: w.date || 'Recente',
            isRecent: isRecent
          };
        }
      }
    });
  });

  const prs = Object.values(prMap);
  if (prs.length === 0) {
    container.innerHTML = `<div class="p-4 text-center text-xs font-mono text-slate-500">Nenhum recorde registrado com séries concluídas ainda.</div>`;
    return;
  }

  prs.forEach(pr => {
    const div = document.createElement("div");
    div.className = "bg-slate-900/80 p-3 rounded-xl tactical-border flex justify-between items-center text-xs font-mono";
    div.innerHTML = `
      <div>
        <div class="flex items-center gap-2">
          <h4 class="font-bold text-white">${pr.name}</h4>
          ${pr.isRecent ? '<span class="px-1.5 py-0.5 rounded bg-brand-lime/20 text-brand-lime border border-brand-lime/40 text-[9px] font-bold uppercase animate-pulse">🏆 Novo PR</span>' : ''}
        </div>
        <span class="text-[10px] text-slate-400">Batido em: ${pr.date}</span>
      </div>
      <div class="text-right">
        <span class="text-brand-lime font-bold block text-sm">${pr.maxWeight} kg</span>
        <span class="text-[10px] text-slate-400 block">1RM: ${pr.estimated1RM} kg</span>
      </div>
    `;
    container.appendChild(div);
  });
}



/* -------------------------------------------------------------
   RELATÓRIO SEMANAL FORJA
   Calculado a partir dos treinos já salvos; não cria tabelas novas.
-------------------------------------------------------------- */
let weeklyReportOffset = 0;

function getWeeklyReportRange(offset = weeklyReportOffset) {
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  const day = start.getDay();
  start.setDate(start.getDate() + (day === 0 ? -6 : 1 - day) + (offset * 7));
  const end = new Date(start);
  end.setDate(end.getDate() + 6);
  return { start, end };
}

function weeklyReportDateKey(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function weeklyReportFormatDate(date) {
  return date.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

function weeklyReportFormatNumber(value, digits = 0) {
  return Number(value || 0).toLocaleString('pt-BR', { maximumFractionDigits: digits, minimumFractionDigits: digits });
}

function getWeeklyReportStats(start, end) {
  const startKey = weeklyReportDateKey(start);
  const endKey = weeklyReportDateKey(end);
  const weekWorkouts = (state.workouts || []).filter(workout => {
    const date = String(workout.date || '').slice(0, 10);
    return date >= startKey && date <= endKey;
  });

  const stats = {
    workouts: 0, volume: 0, completedSets: 0, completedExercises: 0,
    trainingDays: new Set(), cardioSessions: 0, cardioMinutes: 0,
    cardioDistance: 0, cardioCalories: 0, groups: {}, workoutNames: []
  };

  weekWorkouts.forEach(workout => {
    const exercises = Array.isArray(workout.exercises) ? workout.exercises : [];
    let workoutHasCompletedActivity = false;
    exercises.forEach(exercise => {
      const isCardio = exercise?.type === 'cardio' || isCardioExercise(exercise?.name || '');
      const sets = Array.isArray(exercise?.sets) ? exercise.sets : [];
      let exerciseHadCompletedSet = false;

      sets.forEach(set => {
        if (!set?.completed) return;
        if (isCardio) {
          const minutes = (Number(set.timeMin) || 0) + ((Number(set.timeSec) || 0) / 60);
          const distance = Number(set.distanceKm) || 0;
          const calories = Number(set.calories) || 0;
          if (minutes <= 0 && distance <= 0 && calories <= 0) return;
          stats.cardioMinutes += minutes;
          stats.cardioDistance += distance;
          stats.cardioCalories += calories;
          stats.cardioSessions += 1;
          exerciseHadCompletedSet = true;
          workoutHasCompletedActivity = true;
        } else {
          const weight = Number(set.weight) || 0;
          const reps = Number(set.reps) || 0;
          if (weight <= 0 || reps <= 0) return;
          const volume = weight * reps;
          stats.volume += volume;
          stats.completedSets += 1;
          exerciseHadCompletedSet = true;
          workoutHasCompletedActivity = true;
          const classification = getWorkoutExerciseClassification(exercise);
          const group = classification.group || 'Outros';
          stats.groups[group] = (stats.groups[group] || 0) + volume;
        }
      });

      if (exerciseHadCompletedSet) stats.completedExercises += 1;
    });

    if (workoutHasCompletedActivity) {
      stats.workouts += 1;
      stats.trainingDays.add(String(workout.date || '').slice(0, 10));
      stats.workoutNames.push({ name: workout.name || 'Treino', date: String(workout.date || '').slice(0, 10) });
    }
  });

  return stats;
}

function changeWeeklyReportWeek(direction) {
  weeklyReportOffset += direction;
  renderWeeklyReport();
}

function renderWeeklyReport() {
  const root = document.getElementById('weeklyReportContent');
  const rangeLabel = document.getElementById('weeklyReportRange');
  if (!root) return;

  const { start, end } = getWeeklyReportRange();
  if (rangeLabel) rangeLabel.textContent = `${weeklyReportFormatDate(start)} — ${weeklyReportFormatDate(end)}`;

  const current = getWeeklyReportStats(start, end);
  const previousStart = new Date(start);
  previousStart.setDate(previousStart.getDate() - 7);
  const previousEnd = new Date(end);
  previousEnd.setDate(previousEnd.getDate() - 7);
  const previous = getWeeklyReportStats(previousStart, previousEnd);
  const weeklyGoal = Number(state.weeklyGoal) || 5;
  const goalPercent = Math.min(Math.round((current.trainingDays.size / weeklyGoal) * 100), 100);

  const deltaLabel = (now, before, unit = '') => {
    if (!before) return now > 0 ? 'Sem base anterior' : '—';
    const pct = Math.round(((now - before) / before) * 100);
    return `${pct > 0 ? '+' : ''}${pct}%${unit}`;
  };

  const groupEntries = Object.entries(current.groups).sort((a, b) => b[1] - a[1]);
  const maxGroupVolume = Math.max(1, ...groupEntries.map(([, volume]) => volume));
  const groupHtml = groupEntries.length ? groupEntries.map(([group, volume]) => `
    <div class="space-y-1">
      <div class="flex justify-between gap-2 text-[11px]"><span class="text-slate-300">${group}</span><strong class="text-white">${weeklyReportFormatNumber(volume)} kg</strong></div>
      <div class="h-2 rounded-full bg-slate-800 overflow-hidden"><div class="h-full rounded-full bg-brand-lime" style="width:${Math.max(2, (volume / maxGroupVolume) * 100)}%"></div></div>
    </div>`).join('') : '<p class="text-xs text-slate-500">Ainda não há séries de musculação concluídas neste período.</p>';

  const dayNames = ['SEG', 'TER', 'QUA', 'QUI', 'SEX', 'SÁB', 'DOM'];
  const dayHtml = dayNames.map((label, index) => {
    const dayDate = new Date(start);
    dayDate.setDate(dayDate.getDate() + index);
    const active = current.trainingDays.has(weeklyReportDateKey(dayDate));
    return `<div class="flex-1 rounded-lg p-2 text-center ${active ? 'bg-brand-lime/15 border border-brand-lime/40' : 'bg-slate-950 border border-slate-800'}"><div class="text-[9px] font-mono ${active ? 'text-brand-lime' : 'text-slate-500'}">${label}</div><div class="mt-1 text-xs font-bold ${active ? 'text-white' : 'text-slate-600'}">${active ? '✓' : '·'}</div></div>`;
  }).join('');

  const workoutsHtml = current.workoutNames.length ? current.workoutNames
    .sort((a, b) => a.date.localeCompare(b.date))
    .map(item => `<div class="flex justify-between gap-3 py-2 border-b border-slate-800 last:border-0"><span class="text-xs text-slate-200">${item.name}</span><span class="text-[10px] text-slate-500 font-mono">${formatWorkoutDate(item.date)}</span></div>`).join('') : '<p class="text-xs text-slate-500">Nenhum treino concluído nesta semana.</p>';

  root.innerHTML = `
    <div id="weeklyReportPrint" class="space-y-3">
      <div class="grid grid-cols-2 gap-2">
        <div class="bg-[#111620] rounded-xl p-3 tactical-border"><p class="text-[9px] font-mono uppercase text-slate-500">Treinos realizados</p><p class="text-2xl font-display font-extrabold text-brand-lime">${current.workouts}</p><p class="text-[9px] text-slate-500">${deltaLabel(current.workouts, previous.workouts)} vs. semana anterior</p></div>
        <div class="bg-[#111620] rounded-xl p-3 tactical-border"><p class="text-[9px] font-mono uppercase text-slate-500">Volume de musculação</p><p class="text-2xl font-display font-extrabold text-white">${weeklyReportFormatNumber(current.volume)} <span class="text-xs">kg</span></p><p class="text-[9px] text-slate-500">${deltaLabel(current.volume, previous.volume)} vs. semana anterior</p></div>
        <div class="bg-[#111620] rounded-xl p-3 tactical-border"><p class="text-[9px] font-mono uppercase text-slate-500">Séries concluídas</p><p class="text-2xl font-display font-extrabold text-white">${current.completedSets}</p><p class="text-[9px] text-slate-500">${current.completedExercises} exercícios executados</p></div>
        <div class="bg-[#111620] rounded-xl p-3 tactical-border"><p class="text-[9px] font-mono uppercase text-slate-500">Meta semanal</p><p class="text-2xl font-display font-extrabold text-white">${goalPercent}%</p><p class="text-[9px] text-slate-500">${current.trainingDays.size} de ${weeklyGoal} dias de treino</p></div>
      </div>

      <div class="bg-[#111620] rounded-xl p-3 tactical-border space-y-3">
        <div class="flex justify-between items-center"><h4 class="text-[10px] font-mono uppercase text-slate-300">Consistência na semana</h4><span class="text-[10px] text-brand-lime font-bold">${current.trainingDays.size}/7 dias</span></div>
        <div class="flex gap-1.5">${dayHtml}</div>
      </div>

      <div class="bg-[#111620] rounded-xl p-3 tactical-border space-y-3">
        <h4 class="text-[10px] font-mono uppercase text-slate-300">Volume por grupamento muscular</h4>
        ${groupHtml}
      </div>

      <div class="bg-[#111620] rounded-xl p-3 tactical-border space-y-3">
        <h4 class="text-[10px] font-mono uppercase text-slate-300">Cardio realizado</h4>
        <div class="grid grid-cols-3 gap-2">
          <div><p class="text-[9px] text-slate-500">Tempo</p><p class="text-sm font-bold text-white">${weeklyReportFormatNumber(current.cardioMinutes, 0)} min</p></div>
          <div><p class="text-[9px] text-slate-500">Distância</p><p class="text-sm font-bold text-white">${weeklyReportFormatNumber(current.cardioDistance, 2)} km</p></div>
          <div><p class="text-[9px] text-slate-500">Calorias</p><p class="text-sm font-bold text-white">${weeklyReportFormatNumber(current.cardioCalories)} kcal</p></div>
        </div>
        <p class="text-[9px] text-slate-500">${current.cardioSessions} etapa(s) de cardio concluída(s). Cardio não é somado ao volume de musculação.</p>
      </div>

      <div class="bg-[#111620] rounded-xl p-3 tactical-border space-y-2">
        <h4 class="text-[10px] font-mono uppercase text-slate-300">Treinos registrados</h4>
        ${workoutsHtml}
      </div>
      <p class="text-[9px] text-slate-500">Relatório calculado com atividades concluídas e salvas no histórico do FORJA. Comparativo considera a semana imediatamente anterior.</p>
    </div>`;

  const printButton = document.getElementById('weeklyReportPrintButton');
  if (printButton) printButton.disabled = false;
}

function printWeeklyReport() {
  if (!document.getElementById('weeklyReportPrint')) return;
  window.print();
}


let muscleHistoryPeriod = 'ALL';
// Granularidade do gráfico: mantém a mesma linha/pontos e altera apenas o agrupamento temporal.
let muscleHistoryGranularity = 'WEEK';

function getWorkoutExerciseClassification(exercise) {
  const db = getExerciseDB();
  const name = String(exercise?.name || '').trim().toLocaleLowerCase('pt-BR');
  const found = db.find(item => String(item.name || '').trim().toLocaleLowerCase('pt-BR') === name);
  return {
    group: found?.forjaGroup || found?.group || 'Outros',
    subgroup: found?.forjaSubgroup || 'Geral'
  };
}

function updateMuscleHistorySubgroups() {
  const groupSelect = document.getElementById('muscleHistoryGroup');
  const subgroupSelect = document.getElementById('muscleHistorySubgroup');
  if (!groupSelect || !subgroupSelect) return;
  const selectedGroup = groupSelect.value;
  const subgroups = new Set();
  getExerciseDB().forEach(ex => {
    const group = ex.forjaGroup || ex.group || 'Outros';
    if (selectedGroup === 'Todos' || group === selectedGroup) subgroups.add(ex.forjaSubgroup || 'Geral');
  });
  const previous = subgroupSelect.value;
  subgroupSelect.innerHTML = '<option value="Todos">Todos os subgrupos</option>';
  [...subgroups].sort((a, b) => a.localeCompare(b, 'pt-BR')).forEach(sub => {
    const option = document.createElement('option');
    option.value = sub;
    option.textContent = sub;
    subgroupSelect.appendChild(option);
  });
  subgroupSelect.value = [...subgroups].includes(previous) ? previous : 'Todos';
}

function setMuscleHistoryPeriod(period) {
  muscleHistoryPeriod = period;
  ['1M', '3M', '6M', 'ALL'].forEach(key => {
    const button = document.getElementById(`musclePeriod-${key}`);
    if (!button) return;
    button.className = key === period
      ? 'px-2 py-1 rounded bg-brand-lime text-black font-bold'
      : 'px-2 py-1 rounded bg-slate-900 border border-slate-800 text-slate-400';
  });
  renderMuscleVolumeAnalysis();
}

function setMuscleHistoryGranularity(granularity) {
  const allowed = ['DAY', 'WEEK', 'MONTH'];
  if (!allowed.includes(granularity)) return;
  muscleHistoryGranularity = granularity;
  allowed.forEach(key => {
    const button = document.getElementById(`muscleGranularity-${key}`);
    if (!button) return;
    button.className = key === granularity
      ? 'px-3 py-1.5 rounded-lg bg-brand-lime text-black font-bold'
      : 'px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-slate-400';
  });
  renderMuscleVolumeAnalysis();
}

function getMuscleHistoryCutoff() {
  if (muscleHistoryPeriod === 'ALL') return null;
  const cutoff = new Date();
  cutoff.setHours(0, 0, 0, 0);
  cutoff.setMonth(cutoff.getMonth() - (muscleHistoryPeriod === '1M' ? 1 : muscleHistoryPeriod === '3M' ? 3 : 6));
  return cutoff;
}

function renderMuscleVolumeAnalysis() {
  const container = document.getElementById('muscleVolumeAnalysisList');
  if (!container) return;
  const groupSelect = document.getElementById('muscleHistoryGroup');
  const subgroupSelect = document.getElementById('muscleHistorySubgroup');
  if (groupSelect && !groupSelect.dataset.ready) {
    const groups = [...new Set(getExerciseDB().map(ex => ex.forjaGroup || ex.group || 'Outros'))].sort((a, b) => a.localeCompare(b, 'pt-BR'));
    groupSelect.innerHTML = '<option value="Todos">Todos os grupos</option>';
    groups.forEach(group => {
      const option = document.createElement('option');
      option.value = group;
      option.textContent = group;
      groupSelect.appendChild(option);
    });
    groupSelect.dataset.ready = '1';
    updateMuscleHistorySubgroups();
  }

  const selectedGroup = groupSelect?.value || 'Todos';
  const selectedSubgroup = subgroupSelect?.value || 'Todos';
  const cutoff = getMuscleHistoryCutoff();
  const buckets = new Map();
  const totalsByGroup = {};
  const totalsBySubgroup = {};
  let totalVolume = 0;
  let totalSets = 0;

  (state.workouts || []).forEach(workout => {
    const dateValue = String(workout.date || '').slice(0, 10);
    if (!dateValue) return;
    const workoutDate = new Date(`${dateValue}T00:00:00`);
    if (cutoff && workoutDate < cutoff) return;
    (Array.isArray(workout.exercises) ? workout.exercises : []).forEach(exercise => {
      if (!exercise?.name) return;
      const classification = getWorkoutExerciseClassification(exercise);
      if (selectedGroup !== 'Todos' && classification.group !== selectedGroup) return;
      if (selectedSubgroup !== 'Todos' && classification.subgroup !== selectedSubgroup) return;
      let exerciseVolume = 0;
      let exerciseSets = 0;
      (Array.isArray(exercise.sets) ? exercise.sets : []).forEach(set => {
        if (!set.completed) return;
        const weight = Number(set.weight) || 0;
        const reps = Number(set.reps) || 0;
        if (weight > 0 && reps > 0) {
          exerciseVolume += weight * reps;
          exerciseSets += 1;
        }
      });
      if (!exerciseSets) return;
      totalVolume += exerciseVolume;
      totalSets += exerciseSets;
      totalsByGroup[classification.group] = (totalsByGroup[classification.group] || 0) + exerciseVolume;
      const muscleLabel = `${classification.group} · ${classification.subgroup}`;
      totalsBySubgroup[muscleLabel] = (totalsBySubgroup[muscleLabel] || 0) + exerciseVolume;
      // Agrupa os mesmos pontos do gráfico por dia, semana ou mês, sem alterar seu visual.
      let bucketKey;
      if (muscleHistoryGranularity === 'DAY') {
        bucketKey = dateValue;
      } else if (muscleHistoryGranularity === 'MONTH') {
        bucketKey = dateValue.slice(0, 7);
      } else {
        const weekStart = new Date(workoutDate);
        const day = (weekStart.getDay() + 6) % 7;
        weekStart.setDate(weekStart.getDate() - day);
        bucketKey = `${weekStart.getFullYear()}-${String(weekStart.getMonth() + 1).padStart(2, '0')}-${String(weekStart.getDate()).padStart(2, '0')}`;
      }
      const bucket = buckets.get(bucketKey) || { volume: 0, sets: 0 };
      bucket.volume += exerciseVolume;
      bucket.sets += exerciseSets;
      buckets.set(bucketKey, bucket);
    });
  });

  const volumeEl = document.getElementById('muscleHistoryTotalVolume');
  const setsEl = document.getElementById('muscleHistoryTotalSets');
  if (volumeEl) volumeEl.textContent = `${Math.round(totalVolume).toLocaleString('pt-BR')} kg`;
  if (setsEl) setsEl.textContent = totalSets.toLocaleString('pt-BR');

  const canvas = document.getElementById('muscleHistoryChart');
  if (canvas && typeof Chart !== 'undefined') {
    if (window.myMuscleHistoryChart instanceof Chart) window.myMuscleHistoryChart.destroy();
    const points = [...buckets.entries()].sort((a, b) => a[0].localeCompare(b[0]));
    if (points.length) {
      window.myMuscleHistoryChart = new Chart(canvas.getContext('2d'), {
        type: 'line',
        data: {
          labels: points.map(([date]) => {
            if (muscleHistoryGranularity === 'DAY') return formatWorkoutDate(date);
            if (muscleHistoryGranularity === 'MONTH') {
              const [year, month] = date.split('-').map(Number);
              return new Date(year, month - 1, 1).toLocaleDateString('pt-BR', { month: 'short', year: '2-digit' });
            }
            return `Sem. ${formatWorkoutDate(date)}`;
          }),
          datasets: [{ label: 'Volume realizado (kg)', data: points.map(([, value]) => Math.round(value.volume)), borderColor: '#a3e635', backgroundColor: 'rgba(163,230,53,0.12)', borderWidth: 2, fill: true, tension: 0.3, pointRadius: 3 }]
        },
        options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false }, tooltip: { callbacks: { label: context => `${Number(context.parsed.y).toLocaleString('pt-BR')} kg` } } }, scales: { x: { ticks: { color: '#94a3b8', maxRotation: 45, minRotation: 0, font: { size: 9 } }, grid: { color: '#1e293b' } }, y: { beginAtZero: true, ticks: { color: '#94a3b8', callback: value => `${Number(value).toLocaleString('pt-BR')} kg` }, grid: { color: '#1e293b' } } } }
      });
    }
  }

  container.innerHTML = '';
  const entries = Object.entries(totalsBySubgroup).sort((a, b) => b[1] - a[1]);
  if (!entries.length) {
    container.innerHTML = '<div class="p-4 text-center text-xs font-mono text-slate-500">Nenhuma série concluída com carga e repetições encontrada neste filtro/período.</div>';
  } else {
    entries.forEach(([group, volume]) => {
      const row = document.createElement('div');
      row.className = 'bg-slate-900/80 p-3 rounded-xl tactical-border flex justify-between items-center text-xs font-mono';
      row.innerHTML = `<span class="font-bold text-white uppercase">${escapeEvaluationText(group)}</span><span class="text-brand-lime font-bold">${Math.round(volume).toLocaleString('pt-BR')} kg</span>`;
      container.appendChild(row);
    });
  }
}


/* -------------------------------------------------------------
   AVALIAÇÃO FÍSICA FORJA — WIZARD, HISTÓRICO E EVOLUÇÃO
-------------------------------------------------------------- */
const EVALUATION_STEPS = [
  { title: "Identificação", eyebrow: "ETAPA 01 / 05" },
  { title: "Dados gerais", eyebrow: "ETAPA 02 / 05" },
  { title: "Circunferências", eyebrow: "ETAPA 03 / 05" },
  { title: "Composição corporal", eyebrow: "ETAPA 04 / 05" },
  { title: "Revisão e observações", eyebrow: "ETAPA 05 / 05" }
];

// Chaves internas da interface -> nomes reais das colunas em public.avaliacoes_fisicas.
// A interface mantém nomes estáveis; a camada abaixo faz a conversão para o schema do Supabase.
const EVALUATION_FIELDS = {
  weight_kg: "evalPeso", height_cm: "evalAltura",
  body_fat_pct: "evalGordura", muscle_mass_kg: "evalMassa",
  waist_cm: "evalCintura", abdomen_cm: "evalAbdomen",
  hip_cm: "evalQuadril", chest_cm: "evalPeitoral",
  right_arm_cm: "evalBracoD", left_arm_cm: "evalBracoE",
  right_thigh_cm: "evalCoxaD", left_thigh_cm: "evalCoxaE",
  right_calf_cm: "evalPanturrilhaD", left_calf_cm: "evalPanturrilhaE"
};


// Guia visual de medidas corporais — FORJA
const MEASUREMENT_GUIDES = {
  'cintura': { title:'Cintura', image:'cintura.webp', position:'Meça na região natural da cintura, aproximadamente a meio caminho entre a última costela palpável e o topo do osso do quadril (crista ilíaca), conforme o protocolo adotado.', steps:['Fique em pé, com o abdômen relaxado e os pés próximos.','Passe a fita ao redor do tronco no ponto definido pelo protocolo.','Mantenha a fita horizontal, ajustada ao corpo sem comprimir a pele.','Faça a leitura ao final de uma expiração normal.'], tip:'Não confunda cintura com a linha do cós da roupa. Use sempre o mesmo ponto anatômico nas próximas avaliações.' },
  'abdomen': { title:'Abdômen', image:'abdomen.webp', position:'A imagem ilustra uma referência comum na altura do umbigo. O ponto exato deve seguir o protocolo de avaliação escolhido pelo profissional.', steps:['Fique em pé e mantenha o abdômen relaxado.','Posicione a fita horizontalmente na referência definida (por exemplo, nível umbilical).','Confira se a fita não está inclinada nem pressionando a pele.','Registre a medida sem contrair o abdômen.'], tip:'Cintura e abdômen não são necessariamente a mesma medida. Registre sempre cada uma no seu ponto padronizado.' },
  'quadril': { title:'Quadril', image:'quadril.webp', position:'Passe a fita ao redor da região de maior circunferência dos glúteos/quadril, mantendo-a paralela ao chão.', steps:['Fique em pé, com os pés juntos ou na posição definida pelo protocolo.','Passe a fita ao redor do quadril, na maior projeção dos glúteos.','Confira de lado se a fita está nivelada e horizontal.','Ajuste sem apertar e registre a medida.'], tip:'A fita deve contornar a região mais larga, sem subir nas costas ou descer na frente.' },
  'peitoral': { title:'Peitoral', image:'peitoral.webp', position:'A referência visual mostra a fita ao redor do tórax na altura definida pelo protocolo de avaliação, mantendo-a horizontal.', steps:['Fique em pé, com os braços relaxados ao lado do corpo.','Posicione a fita ao redor do tórax no ponto anatômico padronizado.','Mantenha a fita nivelada nas costas e na frente.','Faça a leitura sem expandir ou contrair exageradamente o peito.'], tip:'O ponto de referência pode variar entre protocolos. O profissional deve escolher um padrão e repeti-lo nas próximas avaliações.' },
  'braco-direito': { title:'Braço direito', image:'braco-direito.webp', position:'A imagem demonstra a fita ao redor do braço. Para medidas padronizadas, o ponto costuma ser definido pela maior circunferência ou por um ponto anatômico previamente marcado.', steps:['Deixe o braço direito relaxado, conforme o protocolo escolhido.','Posicione a fita perpendicular ao eixo do braço.','Ajuste sem comprimir a pele e confira se não está inclinada.','Registre e repita o mesmo procedimento nas próximas avaliações.'], tip:'Não compare braço contraído com braço relaxado. Mantenha a mesma condição em todas as medições.' },
  'braco-esquerdo': { title:'Braço esquerdo', image:'braco-esquerdo.webp', position:'Repita no braço esquerdo o mesmo ponto anatômico e a mesma condição usados no braço direito.', steps:['Mantenha o braço esquerdo na posição definida pelo protocolo.','Passe a fita no mesmo ponto relativo utilizado no braço direito.','Deixe a fita perpendicular ao braço, sem apertar.','Registre o valor separadamente.'], tip:'Use o mesmo método nos dois lados para que a comparação entre braço direito e esquerdo seja válida.' },
  'coxa-direita': { title:'Coxa direita', image:'coxa-direita.webp', position:'A imagem mostra a fita ao redor da coxa. O ponto deve ser definido pelo protocolo (por exemplo, ponto médio entre referências anatômicas ou maior circunferência).', steps:['Fique em pé com o peso distribuído conforme orientação do profissional.','Posicione a fita no ponto padronizado da coxa direita.','Mantenha a fita perpendicular ao eixo da perna e sem comprimir.','Registre a medida.'], tip:'Marque ou registre a distância do ponto de referência para repetir a medição no mesmo local.' },
  'coxa-esquerda': { title:'Coxa esquerda', image:'coxa-esquerda.webp', position:'Repita no lado esquerdo o mesmo ponto anatômico utilizado na coxa direita.', steps:['Adote a mesma postura usada na medição do lado direito.','Posicione a fita na referência equivalente da coxa esquerda.','Confira se a fita está nivelada e sem compressão.','Registre separadamente.'], tip:'A comparação entre lados só é útil quando a posição e a técnica são iguais.' },
  'panturrilha-direita': { title:'Panturrilha direita', image:'panturrilha-direita.webp', position:'A referência ilustrada é a maior circunferência da panturrilha direita.', steps:['Fique em pé e mantenha a musculatura relaxada.','Desloque a fita até encontrar a maior circunferência da panturrilha.','Mantenha a fita perpendicular à perna, sem apertar.','Registre a medida.'], tip:'Não meça sobre a roupa. Procure a maior circunferência e repita o mesmo ponto nas avaliações futuras.' },
  'panturrilha-esquerda': { title:'Panturrilha esquerda', image:'panturrilha-esquerda.webp', position:'Repita no lado esquerdo a busca pela maior circunferência da panturrilha.', steps:['Fique na mesma posição usada para medir a perna direita.','Localize a maior circunferência da panturrilha esquerda.','Mantenha a fita nivelada e sem compressão.','Registre o valor separadamente.'], tip:'Mantenha o mesmo procedimento nos dois lados para acompanhar a evolução de forma consistente.' }
};

function openMeasurementGuide(key) {
  const guide = MEASUREMENT_GUIDES[key];
  const modal = document.getElementById('measurementGuideModal');
  if (!guide || !modal) return;
  document.getElementById('measurementGuideTitle').textContent = guide.title;
  const image = document.getElementById('measurementGuideImage');
  image.src = `assets/measurement-guides/${guide.image}`;
  image.alt = `Demonstração visual de como medir ${guide.title.toLowerCase()}`;
  document.getElementById('measurementGuidePosition').textContent = guide.position;
  document.getElementById('measurementGuideTip').textContent = guide.tip;
  document.getElementById('measurementGuideSteps').innerHTML = guide.steps.map(step => `<li>${step}</li>`).join('');
  modal.classList.remove('hidden');
  document.body.classList.add('overflow-hidden');
}

function closeMeasurementGuide() {
  const modal = document.getElementById('measurementGuideModal');
  if (modal) modal.classList.add('hidden');
  document.body.classList.remove('overflow-hidden');
}

const EVALUATION_DB_COLUMNS = {
  evaluation_date: "data_avaliacao",
  weight_kg: "peso_kg",
  height_cm: "altura_cm",
  body_fat_pct: "gordura_percentual",
  muscle_mass_kg: "massa_muscular_kg",
  responsible: "responsavel",
  method: "metodo_avaliacao",
  observations: "observacoes",
  waist_cm: "cintura_cm",
  abdomen_cm: "abdomen_cm",
  hip_cm: "quadril_cm",
  chest_cm: "peitoral_cm",
  right_arm_cm: "braco_direito_cm",
  left_arm_cm: "braco_esquerdo_cm",
  right_thigh_cm: "coxa_direita_cm",
  left_thigh_cm: "coxa_esquerda_cm",
  right_calf_cm: "panturrilha_direita_cm",
  left_calf_cm: "panturrilha_esquerda_cm"
};

function mapEvaluationFromDatabase(row) {
  const mapped = { ...row };
  Object.entries(EVALUATION_DB_COLUMNS).forEach(([appKey, dbKey]) => {
    mapped[appKey] = row[dbKey] ?? null;
  });
  return mapped;
}

function mapEvaluationToDatabase(payload) {
  const mapped = {};
  Object.entries(payload).forEach(([appKey, value]) => {
    const dbKey = EVALUATION_DB_COLUMNS[appKey] || appKey;
    mapped[dbKey] = value;
  });
  return mapped;
}

function evaluationNumber(id) {
  const el = document.getElementById(id);
  if (!el || el.value.trim() === "") return null;
  const value = Number(String(el.value).replace(",", "."));
  return Number.isFinite(value) ? value : null;
}

function setEvaluationField(id, value) {
  const el = document.getElementById(id);
  if (el) el.value = value === null || value === undefined ? "" : value;
}

function startPhysicalEvaluation() {
  state.editingEvaluationId = null;
  state.evaluationStep = 1;
  clearPhysicalEvaluationForm();
  const date = document.getElementById("evalDate");
  if (date) date.value = new Date().toISOString().slice(0, 10);
  document.getElementById("physicalEvaluationWizard")?.classList.remove("hidden");
  showEvaluationStep(1);
  document.getElementById("physicalEvaluationWizard")?.scrollIntoView({ behavior: "smooth", block: "start" });
}

function cancelPhysicalEvaluation() {
  document.getElementById("physicalEvaluationWizard")?.classList.add("hidden");
  state.editingEvaluationId = null;
}

function clearPhysicalEvaluationForm() {
  ["evalDate","evalResponsible","evalPeso","evalAltura","evalCintura","evalAbdomen",
   "evalQuadril","evalPeitoral","evalBracoD","evalBracoE","evalCoxaD","evalCoxaE",
   "evalPanturrilhaD","evalPanturrilhaE","evalGordura","evalMassa","evalMetodo","evalObs"]
    .forEach(id => setEvaluationField(id, ""));
  updateEvaluationBMI();
}

function showEvaluationStep(step) {
  state.evaluationStep = Math.max(1, Math.min(5, step));
  document.querySelectorAll(".eval-step").forEach((el, index) => {
    el.classList.toggle("hidden", index + 1 !== state.evaluationStep);
  });
  const meta = EVALUATION_STEPS[state.evaluationStep - 1];
  document.getElementById("evalStepEyebrow").textContent = meta.eyebrow;
  document.getElementById("evalStepTitle").textContent = meta.title;
  document.getElementById("evalStepProgress").style.width = `${state.evaluationStep * 20}%`;
  document.getElementById("evalBackBtn").classList.toggle("hidden", state.evaluationStep === 1);
  document.getElementById("evalNextBtn").classList.toggle("hidden", state.evaluationStep === 5);
  document.getElementById("evalSaveBtn").classList.toggle("hidden", state.evaluationStep !== 5);
  if (state.evaluationStep === 5) updateEvaluationReview();
}

function changeEvaluationStep(direction) {
  const next = state.evaluationStep + direction;
  if (next < 1 || next > 5) return;
  if (next === 2 && !document.getElementById("evalDate").value) {
    document.getElementById("evalDate").value = new Date().toISOString().slice(0, 10);
  }
  showEvaluationStep(next);
}

function updateEvaluationBMI() {
  const weight = evaluationNumber("evalPeso");
  const height = evaluationNumber("evalAltura");
  const value = document.getElementById("evalBMIValue");
  const status = document.getElementById("evalBMIStatus");
  if (!value || !status) return;
  if (!weight || !height || height <= 0) {
    value.textContent = "--";
    status.textContent = "Informe peso e altura";
    return;
  }
  const bmi = weight / Math.pow(height / 100, 2);
  value.textContent = bmi.toFixed(1).replace(".", ",");
  status.textContent = bmi < 18.5 ? "Abaixo da faixa de referência" :
    bmi < 25 ? "Faixa de referência para adultos" :
    bmi < 30 ? "Acima da faixa de referência" : "Faixa elevada — requer avaliação";
}

function updateEvaluationReview() {
  const summary = document.getElementById("evalReviewSummary");
  if (!summary) return;
  const weight = evaluationNumber("evalPeso");
  const height = evaluationNumber("evalAltura");
  const bmi = weight && height ? (weight / Math.pow(height / 100, 2)).toFixed(1).replace(".", ",") : "--";
  const filled = Object.values(EVALUATION_FIELDS).filter(id => evaluationNumber(id) !== null).length;
  summary.innerHTML = `
    <p class="font-bold text-white mb-2">RESUMO DA AVALIAÇÃO</p>
    <p>Data: ${escapeEvaluationText(document.getElementById("evalDate").value || "Não informada")}</p>
    <p>Peso: ${weight ?? "--"} kg · Altura: ${height ?? "--"} cm · IMC: ${bmi}</p>
    <p>Gordura: ${evaluationNumber("evalGordura") ?? "--"}% · Massa muscular: ${evaluationNumber("evalMassa") ?? "--"} kg</p>
    <p>Campos numéricos preenchidos: ${filled}</p>`;
}

function escapeEvaluationText(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"
  }[char]));
}

function editPhysicalEvaluation(id) {
  const item = state.evaluations.find(ev => String(ev.id) === String(id));
  if (!item) return;
  state.editingEvaluationId = item.id;
  clearPhysicalEvaluationForm();
  setEvaluationField("evalDate", item.evaluation_date || (item.created_at || "").slice(0,10));
  setEvaluationField("evalResponsible", item.responsible || "");
  Object.entries(EVALUATION_FIELDS).forEach(([column, fieldId]) => setEvaluationField(fieldId, item[column]));
  setEvaluationField("evalMetodo", item.method || "");
  setEvaluationField("evalObs", item.observations || "");
  updateEvaluationBMI();
  document.getElementById("physicalEvaluationWizard")?.classList.remove("hidden");
  showEvaluationStep(1);
  document.getElementById("physicalEvaluationWizard")?.scrollIntoView({ behavior: "smooth", block: "start" });
}

async function savePhysicalEvaluation() {
  if (!supabaseClient || !state.user) {
    FORJA.notify("Faça login para salvar sua avaliação.");
    return;
  }
  // Monta primeiro o objeto lógico da interface e depois converte para os nomes
  // reais das colunas existentes no Supabase.
  const appPayload = {
    user_id: state.user.id,
    evaluation_date: document.getElementById("evalDate").value || new Date().toISOString().slice(0,10),
    responsible: document.getElementById("evalResponsible").value.trim() || null,
    method: document.getElementById("evalMetodo").value || null,
    observations: document.getElementById("evalObs").value.trim() || null
  };
  Object.entries(EVALUATION_FIELDS).forEach(([key, fieldId]) => appPayload[key] = evaluationNumber(fieldId));

  const hasData = Object.entries(appPayload).some(([key, value]) =>
    !["user_id","evaluation_date","responsible","method","observations"].includes(key) && value !== null
  ) || !!appPayload.observations;
  if (!hasData) {
    FORJA.notify("Informe pelo menos um dado corporal antes de salvar.");
    showEvaluationStep(2);
    return;
  }

  const payload = mapEvaluationToDatabase(appPayload);
  const saveButton = document.getElementById("evalSaveBtn");
  saveButton.disabled = true;
  saveButton.textContent = "SALVANDO...";
  try {
    let result;
    if (state.editingEvaluationId) {
      result = await supabaseClient.from("avaliacoes_fisicas")
        .update(payload).eq("id", state.editingEvaluationId).eq("user_id", state.user.id);
    } else {
      result = await supabaseClient.from("avaliacoes_fisicas").insert(payload);
    }
    if (result.error) throw result.error;
    await fetchEvaluations();
    renderPhysicalEvaluations();
    cancelPhysicalEvaluation();
    FORJA.notify("Avaliação salva com sucesso!");
  } catch (error) {
    console.error("Erro ao salvar avaliação física:", error);
    const detail = [
      error?.message ? `Mensagem: ${error.message}` : null,
      error?.code ? `Código: ${error.code}` : null,
      error?.details ? `Detalhes: ${error.details}` : null,
      error?.hint ? `Sugestão: ${error.hint}` : null
    ].filter(Boolean).join("\\n") || "Erro desconhecido retornado pelo Supabase.";
    FORJA.notify(`Não foi possível salvar a avaliação.\\n\\n${detail}`);
  } finally {
    saveButton.disabled = false;
    saveButton.textContent = "SALVAR AVALIAÇÃO";
  }
}

async function deletePhysicalEvaluation(id) {
  if (!(await FORJA.confirm("Deseja excluir esta avaliação? Esta ação não poderá ser desfeita.", { title: "Excluir avaliação", confirmText: "EXCLUIR" }))) return;
  try {
    const { error } = await supabaseClient.from("avaliacoes_fisicas")
      .delete().eq("id", id).eq("user_id", state.user.id);
    if (error) throw error;
    await fetchEvaluations();
    renderPhysicalEvaluations();
  } catch (error) {
    console.error("Erro ao excluir avaliação:", error);
    FORJA.notify("Não foi possível excluir a avaliação.");
  }
}

function formatEvaluationDate(dateValue) {
  if (!dateValue) return "Data não informada";
  const date = new Date(`${dateValue.slice(0,10)}T12:00:00`);
  return Number.isNaN(date.getTime()) ? dateValue : date.toLocaleDateString("pt-BR");
}

function renderPhysicalEvaluations() {
  const items = [...(state.evaluations || [])].sort((a,b) =>
    String(b.evaluation_date || b.created_at || "").localeCompare(String(a.evaluation_date || a.created_at || ""))
  );
  const latest = items[0];
  const setText = (id, value) => { const el = document.getElementById(id); if (el) el.textContent = value; };
  setText("evalTotalCount", items.length);
  setText("evalCurrentWeight", latest?.weight_kg != null ? Number(latest.weight_kg).toLocaleString("pt-BR",{maximumFractionDigits:1}) : "--");
  setText("evalCurrentFat", latest?.body_fat_pct != null ? Number(latest.body_fat_pct).toLocaleString("pt-BR",{maximumFractionDigits:1}) : "--");
  setText("evalLastDate", latest ? `Última: ${formatEvaluationDate(latest.evaluation_date || latest.created_at)}` : "Ainda sem registros");
  setText("evalHistoryCount", `${items.length} ${items.length === 1 ? "registro" : "registros"}`);

  const history = document.getElementById("evaluationsHistoryList");
  if (history) {
    if (!items.length) {
      history.innerHTML = '<p class="py-4 text-center text-xs text-slate-500">Nenhuma avaliação registrada. Sua primeira avaliação aparecerá aqui.</p>';
    } else {
      history.innerHTML = items.map(item => `
        <article class="rounded-xl border border-slate-800 bg-slate-900/60 p-3 space-y-2">
          <div class="flex items-start justify-between gap-2">
            <div><p class="text-xs font-bold text-white">${formatEvaluationDate(item.evaluation_date || item.created_at)}</p>
            <p class="text-[10px] text-slate-500">${escapeEvaluationText(item.method || "Método não informado")}</p></div>
            <span class="rounded-md bg-brand-lime/10 px-2 py-1 text-[9px] font-mono text-brand-lime">${item.weight_kg != null ? `${Number(item.weight_kg).toLocaleString("pt-BR")} kg` : "Sem peso"}</span>
          </div>
          <div class="grid grid-cols-3 gap-2 text-[10px]">
            <div><span class="text-slate-500 block">Gordura</span><strong class="text-slate-200">${item.body_fat_pct != null ? `${item.body_fat_pct}%` : "--"}</strong></div>
            <div><span class="text-slate-500 block">Músculo</span><strong class="text-slate-200">${item.muscle_mass_kg != null ? `${item.muscle_mass_kg} kg` : "--"}</strong></div>
            <div><span class="text-slate-500 block">Cintura</span><strong class="text-slate-200">${item.waist_cm != null ? `${item.waist_cm} cm` : "--"}</strong></div>
          </div>
          <div class="flex gap-2 pt-1">
            <button type="button" onclick="editPhysicalEvaluation('${String(item.id).replace(/'/g,"")}')" class="flex-1 rounded-lg border border-slate-700 py-2 text-[10px] font-mono text-slate-300">EDITAR</button>
            <button type="button" onclick="deletePhysicalEvaluation('${String(item.id).replace(/'/g,"")}')" class="rounded-lg border border-red-900/60 px-3 py-2 text-[10px] font-mono text-red-400">EXCLUIR</button>
          </div>
        </article>`).join("");
    }
  }

  const empty = document.getElementById("evalEvolutionEmpty");
  const content = document.getElementById("evalEvolutionContent");
  if (empty && content) {
    empty.classList.toggle("hidden", items.length > 0);
    content.classList.toggle("hidden", items.length === 0);
  }
  if (items.length) {
    const oldest = items[items.length - 1];
    const delta = (newValue, oldValue, unit) => newValue == null || oldValue == null ? "--" :
      `${Number(newValue-oldValue)>0?"+":""}${Number(newValue-oldValue).toLocaleString("pt-BR",{maximumFractionDigits:1})} ${unit}`;
    setText("evalWeightDelta", delta(latest.weight_kg, oldest.weight_kg, "kg"));
    setText("evalWaistDelta", delta(latest.waist_cm, oldest.waist_cm, "cm"));
    const trend = document.getElementById("evalTrendList");
    if (trend) {
      const metrics = [
        ["Peso", "weight_kg", "kg"], ["Gordura corporal", "body_fat_pct", "%"],
        ["Massa muscular", "muscle_mass_kg", "kg"], ["Cintura", "waist_cm", "cm"]
      ];
      trend.innerHTML = metrics.map(([label,key,unit]) => {
        const values = items.filter(x => x[key] != null).slice(0,6).reverse();
        if (!values.length) return "";
        const max = Math.max(...values.map(x => Number(x[key])), 1);
        return `<div class="rounded-lg bg-slate-900/60 p-2"><div class="mb-2 flex justify-between text-[10px]"><span class="text-slate-400">${label}</span><strong class="text-white">${values[values.length-1][key]} ${unit}</strong></div><div class="flex h-10 items-end gap-1">${values.map(x => `<div title="${formatEvaluationDate(x.evaluation_date || x.created_at)}: ${x[key]} ${unit}" class="flex-1 rounded-t bg-brand-lime/70" style="height:${Math.max(12,Number(x[key])/max*100)}%"></div>`).join("")}</div></div>`;
      }).join("");
    }
  }
}
