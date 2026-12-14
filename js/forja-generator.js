/* FORJA INTELIGENTE | Motor de montagem automatizada baseado no catálogo local. */
(function () {
  "use strict";
  const $ = id => document.getElementById(id);
  const db = () => Array.isArray(window.EXERCISE_DATABASE) ? window.EXERCISE_DATABASE : [];
  let generated = [];

  const splits = {
    2: [
      { title:"Corpo inteiro A", groups:["Pernas","Peito","Costas","Ombros","Braços","Core"] },
      { title:"Corpo inteiro B", groups:["Pernas","Costas","Peito","Ombros","Braços","Core"] }
    ],
    3: [
      { title:"Corpo inteiro A", groups:["Pernas","Peito","Costas","Ombros","Braços","Core"] },
      { title:"Corpo inteiro B", groups:["Pernas","Costas","Peito","Ombros","Braços","Core"] },
      { title:"Corpo inteiro C", groups:["Pernas","Peito","Costas","Ombros","Braços","Core"] }
    ],
    4: [
      { title:"Superior A", groups:["Peito","Costas","Ombros","Braços"] },
      { title:"Inferior A", groups:["Pernas","Core"] },
      { title:"Superior B", groups:["Costas","Peito","Ombros","Braços"] },
      { title:"Inferior B", groups:["Pernas","Core"] }
    ],
    5: [
      { title:"Empurrar", groups:["Peito","Ombros","Braços"] },
      { title:"Puxar", groups:["Costas","Braços"] },
      { title:"Pernas", groups:["Pernas","Core"] },
      { title:"Superior", groups:["Peito","Costas","Ombros"] },
      { title:"Inferior", groups:["Pernas","Core"] }
    ],
    6: [
      { title:"Push A", groups:["Peito","Ombros","Braços"] },
      { title:"Pull A", groups:["Costas","Braços"] },
      { title:"Legs A", groups:["Pernas","Core"] },
      { title:"Push B", groups:["Peito","Ombros","Braços"] },
      { title:"Pull B", groups:["Costas","Braços"] },
      { title:"Legs B", groups:["Pernas","Core"] }
    ]
  };

  function allowedAtHome(ex) {
    return /peso corporal|halter|el[aá]stic|kettlebell|barra fixa|colchonete|corda|banco|mochila/i.test(ex.equipment || "");
  }
  function getPool(group, profile) {
    return db().filter(ex => {
      if (ex.group !== group || ex.type === "cardio") return false;
      if (profile.place === "home" && !allowedAtHome(ex)) return false;
      const level = String(ex.level || "").toLowerCase();
      if (profile.level !== "avancado" && /avanc|avanç/.test(level)) return false;
      return true;
    }).sort((a,b) => {
      const ac = a.movementType === "composto" ? 0 : 1;
      const bc = b.movementType === "composto" ? 0 : 1;
      return ac-bc;
    });
  }
  function build(profile) {
    const days = splits[profile.days] || splits[3];
    const cardio = db().filter(ex => ex.group === "Cardio" || ex.type === "cardio");
    return days.map((day, idx) => {
      const used = new Set();
      const list = [];
      day.groups.forEach(group => {
        let count = ["Peito","Costas","Pernas"].includes(group) ? 2 : 1;
        if (profile.days <= 3 && group !== "Core") count = 1;
        if (profile.days >= 4 && group === "Braços") count = 1;
        const pool = getPool(group, profile);
        let n = 0;
        for (const ex of pool) {
          if (n >= count || used.has(ex.id)) continue;
          used.add(ex.id);
          list.push({
            name: ex.name,
            type: "weight_reps",
            sets: (profile.level === "iniciante" || profile.goal === "Emagrecimento" || profile.goal === "Condicionamento") ? 2 : 3,
            rest: ex.movementType === "composto" ? 90 : 60
          });
          n++;
        }
      });
      const exerciseLimit = profile.duration <= 30 ? 4 : profile.duration <= 45 ? 5 : profile.duration <= 60 ? 6 : 8;
      list.splice(exerciseLimit);
      if ((profile.addCardio || profile.goal === "Emagrecimento" || profile.goal === "Condicionamento") &&
          cardio.length && (idx % 2 === 1 || profile.days === 2)) {
        const ex = cardio[idx % cardio.length];
        list.push({ name:ex.name, type:"cardio", durationMin:profile.level === "iniciante" ? 10 : 15 });
      }
      const label = `FORJA ${profile.goal} — Treino ${String.fromCharCode(65+idx)} — ${day.title}`;
      return {
        user_id: null,
        name: label,
        title: label,
        division: String.fromCharCode(65+idx),
        exercises_config: list
      };
    }).filter(day => day.exercises_config.length);
  }

  window.openForjaGenerator = () => $("modalForjaGenerator")?.classList.remove("hidden");
  window.closeForjaGenerator = () => $("modalForjaGenerator")?.classList.add("hidden");
  window.closeForjaGeneratorPreview = () => $("modalForjaGeneratorPreview")?.classList.add("hidden");

  window.generateForjaTemplate = function () {
    const profile = {
      goal: $("fgGoal").value,
      level: $("fgLevel").value,
      days: parseInt($("fgDays").value,10),
      duration: parseInt($("fgDuration").value,10),
      place: $("fgPlace").value,
      addCardio: $("fgCardio").checked
    };
    generated = build(profile);
    if (!generated.length) {
      if (typeof FORJA !== "undefined" && FORJA.notify) FORJA.notify("Não encontramos exercícios compatíveis. Tente Academia ou revise os equipamentos do catálogo.");
      else alert("Não encontramos exercícios compatíveis. Tente Academia ou revise os equipamentos do catálogo.");
      return;
    }
    const list = $("fgPreviewDays");
    list.innerHTML = generated.map(day => `
      <div class="rounded-xl border border-slate-800 bg-slate-950/70 p-3 space-y-2">
        <div class="flex items-center justify-between">
          <strong class="text-sm text-white">${day.title}</strong>
          <span class="text-[10px] font-mono text-brand-lime">${day.exercises_config.length} exercícios</span>
        </div>
        <ul class="space-y-1">${day.exercises_config.map(ex => `<li class="text-xs text-slate-300 flex justify-between gap-2"><span>${ex.name}</span><span class="text-slate-500 whitespace-nowrap">${ex.type === "cardio" ? `${ex.durationMin} min` : `${ex.sets} × 8–12`}</span></li>`).join("")}</ul>
      </div>`).join("");
    $("fgPreviewSummary").textContent = `${generated.length} fichas • ${profile.days} dias por semana • ${profile.goal}`;
    window.closeForjaGenerator();
    $("modalForjaGeneratorPreview").classList.remove("hidden");
  };

  window.saveForjaGeneratedPlan = async function () {
    if (!generated.length || typeof window.persistForjaGeneratedTemplates !== "function") {
      if (typeof FORJA !== "undefined" && FORJA.notify) FORJA.notify("Não foi possível preparar o salvamento. Atualize a página e tente novamente.");
      else alert("Não foi possível preparar o salvamento. Atualize a página e tente novamente.");
      return;
    }
    const btn = $("fgSavePlan");
    btn.disabled = true;
    btn.textContent = "SALVANDO...";
    try {
      await window.persistForjaGeneratedTemplates(generated);
      generated = [];
      window.closeForjaGeneratorPreview();
    } finally {
      btn.disabled = false;
      btn.textContent = "SALVAR TODAS AS FICHAS";
    }
  };
})();
