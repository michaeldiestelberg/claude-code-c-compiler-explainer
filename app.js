/* Static site JS — no external deps */

(function(){
  const $ = (sel, root=document) => root.querySelector(sel);
  const $$ = (sel, root=document) => Array.from(root.querySelectorAll(sel));

  // ---------------------------
  // Theme toggle
  // ---------------------------
  const THEME_KEY = "ccc_harness_theme";
  const prefersDark = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
  const savedTheme = localStorage.getItem(THEME_KEY);
  const theme = savedTheme || (prefersDark ? "dark" : "light");
  document.documentElement.dataset.theme = theme;

  const themeBtn = $("#themeToggle");
  if (themeBtn){
    themeBtn.addEventListener("click", () => {
      const cur = document.documentElement.dataset.theme || "light";
      const next = cur === "dark" ? "light" : "dark";
      document.documentElement.dataset.theme = next;
      localStorage.setItem(THEME_KEY, next);
    });
  }

  // ---------------------------
  // Copy-to-clipboard buttons
  // ---------------------------
  $$(".copyBtn").forEach(btn => {
    const targetSel = btn.getAttribute("data-copy-target");
    const target = targetSel ? $(targetSel) : null;
    if (!target) return;

    btn.addEventListener("click", async () => {
      const text = target.innerText;
      try{
        await navigator.clipboard.writeText(text);
        const old = btn.innerText;
        btn.innerText = "Copied";
        setTimeout(() => btn.innerText = old, 900);
      }catch(e){
        alert("Could not copy. Your browser may block clipboard access for file:// pages. Try serving with a local HTTP server.");
      }
    });
  });

  // ---------------------------
  // Diagram interactions
  // ---------------------------
  const diagramInfo = {
    loop: {
      title: "Infinite loop harness",
      body: "A tiny bash loop repeatedly starts a fresh Claude Code session. Logs are written per-commit. This removes the 'agent stops and waits for input' failure mode."
    },
    agents: {
      title: "Parallel agents (containers)",
      body: "Multiple Claude instances run simultaneously. Each agent gets isolation (fresh container + its own workspace clone) and pushes changes back upstream."
    },
    repo: {
      title: "Upstream Git repo (shared state)",
      body: "Git is the shared memory and source of truth. Agents pull, merge, push. History + diffs + conflicts are all coordination signals."
    },
    locks: {
      title: "Lock files in current_tasks/",
      body: "Agents claim tasks by creating a lock file (e.g., current_tasks/parse_if_statement.txt). If two agents claim the same lock, Git conflicts force one to pick a different task."
    },
    tests: {
      title: "Tests, verifiers, CI",
      body: "Autonomy only works if the verifier is high quality. The author invested in test suites, build scripts, and stricter CI to prevent regressions as new features land."
    },
    logs: {
      title: "Logs + progress artifacts",
      body: "To avoid context pollution, the harness keeps console output small and writes details to logs. Agents also keep READMEs/progress notes so fresh sessions can orient quickly."
    }
  };

  const titleEl = $("#diagramTitle");
  const bodyEl = $("#diagramBody");
  const nodes = $$(".node", $("#harnessSvg") || document);

  function activateNode(key){
    nodes.forEach(n => n.classList.toggle("is-active", n.getAttribute("data-node") === key));
    const info = diagramInfo[key];
    if (!info) return;
    if (titleEl) titleEl.textContent = info.title;
    if (bodyEl) bodyEl.textContent = info.body;
  }

  nodes.forEach(node => {
    node.addEventListener("click", () => {
      const key = node.getAttribute("data-node");
      activateNode(key);
    });
  });

  // ---------------------------
  // Role tabs
  // ---------------------------
  const roleData = {
    core: {
      title: "Core bugfixers",
      bullets: [
        "Pick a failing test or build script target.",
        "Lock a task file to avoid duplicate claims.",
        "Implement the smallest fix that moves the needle.",
        "Run verifiers (fast sampling by default) and push."
      ],
      sample: [
        "current_tasks/fix_preprocessor_directive.txt",
        "current_tasks/parse_initializer_list.txt",
        "current_tasks/codegen_inline_asm_constraints.txt"
      ]
    },
    dedupe: {
      title: "Deduper",
      bullets: [
        "Search for duplicated logic that emerged from parallel development.",
        "Factor shared code into one implementation.",
        "Add regression tests to prevent divergence."
      ],
      sample: [
        "current_tasks/dedupe_integer_promotion_logic.txt",
        "current_tasks/consolidate_error_reporting.txt"
      ]
    },
    perf: {
      title: "Compiler performance agent",
      bullets: [
        "Reduce compile-time hotspots (parser, IR building, optimizations).",
        "Improve incremental build speed and reduce allocations.",
        "Benchmark representative workloads."
      ],
      sample: [
        "current_tasks/profile_parser_hotpath.txt",
        "current_tasks/reduce_allocations_in_ssa_builder.txt"
      ]
    },
    codegen: {
      title: "Codegen efficiency agent",
      bullets: [
        "Improve emitted machine code quality (peepholes, register allocation heuristics).",
        "Add microbenchmarks and compare against known-good compilers when possible.",
        "Avoid changing semantics while improving performance."
      ],
      sample: [
        "current_tasks/peephole_redundant_moves.txt",
        "current_tasks/improve_branch_lowering.txt"
      ]
    },
    rust: {
      title: "Rust design critic",
      bullets: [
        "Review structure and ergonomics like a Rust engineer would.",
        "Refactor modules for clarity, reduce coupling, improve error handling.",
        "Make changes safe + test-backed to avoid regressions."
      ],
      sample: [
        "current_tasks/refactor_ir_module_layout.txt",
        "current_tasks/standardize_result_types.txt"
      ]
    },
    docs: {
      title: "Documentation keeper",
      bullets: [
        "Keep READMEs and progress docs up to date so new sessions can orient quickly.",
        "Document how to reproduce failures and how to run key tests.",
        "Capture what was tried when stuck (avoid repeating dead ends)."
      ],
      sample: [
        "current_tasks/update_building_linux_walkthrough.txt",
        "current_tasks/document_fast_test_mode.txt"
      ]
    }
  };

  const rolePanel = $("#rolePanel");
  const tabs = $$(".tab");
  function renderRole(key){
    const role = roleData[key];
    if (!rolePanel || !role) return;
    rolePanel.innerHTML = `
      <div class="card__title">${role.title}</div>
      <ul class="bullets">
        ${role.bullets.map(b => `<li>${escapeHtml(b)}</li>`).join("")}
      </ul>
      <div class="muted" style="margin-top:10px; font-size:13px;">Example lock files (illustrative):</div>
      <ul class="bullets">
        ${role.sample.map(s => `<li><code>${escapeHtml(s)}</code></li>`).join("")}
      </ul>
      <div class="muted" style="margin-top:10px; font-size:12px;">
        Note: lock file names here are illustrative; the write-up only provides a few explicit examples.
      </div>
    `;
  }

  function escapeHtml(s){
    return String(s).replace(/[&<>"']/g, c => ({
      "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"
    }[c]));
  }

  if (tabs.length){
    tabs.forEach(t => {
      t.addEventListener("click", () => {
        tabs.forEach(x => {
          x.classList.toggle("is-active", x === t);
          x.setAttribute("aria-selected", x === t ? "true" : "false");
        });
        renderRole(t.getAttribute("data-role"));
      });
    });
    renderRole("core");
  }

  // ---------------------------
  // Simulator
  // ---------------------------
  class Simulator{
    constructor(){
      this.running = false;
      this.timer = null;
      this.reset();
    }

    reset(){
      this.tick = 0;
      this.conflicts = 0;
      this.events = [];
      this.scenario = "tests";
      this.agentCount = 8;
      this.conflictRate = 0.15; // probability on merge
      this.tasks = [];
      this.agents = [];
      this._initScenario();
    }

    configure({scenario, agentCount, conflictRate}){
      this.scenario = scenario;
      this.agentCount = agentCount;
      this.conflictRate = conflictRate;
      this._initScenario();
      this._emit("RESET", `Scenario="${scenario}", agents=${agentCount}, mergeConflictRate=${Math.round(conflictRate*100)}%`);
    }

    _initScenario(){
      const makeTasks = (n, prefix) => Array.from({length:n}).map((_,i) => ({
        id: `${prefix}_${i+1}`,
        name: `${prefix}_${i+1}`,
        status: "todo",
        lockedBy: null
      }));

      if (this.scenario === "tests"){
        this.tasks = makeTasks(30, "failing_test");
      } else if (this.scenario === "giant"){
        this.tasks = [{ id:"kernel_build", name:"kernel_build", status:"todo", lockedBy:null }];
      } else { // oracle
        // Think of these as "subsets" or "file groups" isolated by an oracle.
        this.tasks = makeTasks(24, "kernel_subset");
      }

      this.agents = Array.from({length:this.agentCount}).map((_,i) => ({
        id: i+1,
        state: "idle",
        taskId: null,
        stepsLeft: 0
      }));
    }

    start(){
      if (this.running) return;
      this.running = true;
      this.timer = setInterval(() => this.step(), 260);
    }

    stop(){
      this.running = false;
      if (this.timer) clearInterval(this.timer);
      this.timer = null;
    }

    step(){
      this.tick++;

      // agents act
      for (const agent of this.agents){
        if (agent.state === "idle"){
          const task = this._pickTaskForAgent(agent);
          if (!task){
            continue;
          }
          // lock
          task.status = "locked";
          task.lockedBy = agent.id;
          agent.state = "work";
          agent.taskId = task.id;
          agent.stepsLeft = this._randInt(2, 5);
          this._emit("LOCK", `Agent ${agent.id} locked current_tasks/${task.name}.txt`);
          this._emit("WORK", `Agent ${agent.id} working on ${task.name} (${agent.stepsLeft} steps)`);
        }
        else if (agent.state === "work"){
          agent.stepsLeft--;
          if (agent.stepsLeft <= 0){
            agent.state = "merge";
            agent.stepsLeft = 1;
            this._emit("MERGE", `Agent ${agent.id} pulling + merging upstream...`);
          }
        }
        else if (agent.state === "merge"){
          // maybe conflict
          if (Math.random() < this.conflictRate){
            this.conflicts++;
            // spend extra step resolving
            this._emit("CONFLICT", `Agent ${agent.id} hit merge conflict → resolved`);
          }
          // push and unlock
          const task = this.tasks.find(t => t.id === agent.taskId);
          if (task){
            task.status = "done";
            task.lockedBy = null;
            this._emit("PUSH", `Agent ${agent.id} pushed commit + removed lock for ${task.name}`);
          }
          agent.state = "idle";
          agent.taskId = null;
          agent.stepsLeft = 0;
        }
      }

      // if done, stop auto-run
      if (this.tasks.every(t => t.status === "done")){
        this._emit("DONE", `All tasks completed in ${this.tick} ticks (conflicts: ${this.conflicts}).`);
        this.stop();
      }

      this._render();
    }

    _pickTaskForAgent(agent){
      // Find first available todo task.
      const candidate = this.tasks.find(t => t.status === "todo");
      if (!candidate) return null;

      // For "giant" scenario, only one agent can lock the one task; others idle.
      if (this.scenario === "giant"){
        if (this.tasks[0].status !== "todo") return null;
        return this.tasks[0];
      }

      // Otherwise, pick any available task.
      const avail = this.tasks.filter(t => t.status === "todo");
      if (!avail.length) return null;
      return avail[Math.floor(Math.random() * avail.length)];
    }

    _emit(tag, msg){
      const line = `[t=${String(this.tick).padStart(3,"0")}] ${tag.padEnd(9," ")} ${msg}`;
      this.events.push(line);
      // keep buffer reasonable
      if (this.events.length > 220) this.events = this.events.slice(-220);
    }

    _randInt(a,b){ return Math.floor(Math.random() * (b-a+1)) + a; }

    // UI hooks (set after init)
    attachUI({progressBar, simStats, agentList, eventLog}){
      this.ui = {progressBar, simStats, agentList, eventLog};
      this._render();
    }

    _render(){
      if (!this.ui) return;
      const done = this.tasks.filter(t => t.status === "done").length;
      const total = this.tasks.length;
      const pct = total ? Math.round((done/total)*100) : 0;
      this.ui.progressBar.style.width = pct + "%";

      const scenarioLabel = this.scenario === "tests"
        ? "Many independent tests"
        : this.scenario === "giant"
          ? "One giant kernel build"
          : "Kernel build with oracle decomposition";

      this.ui.simStats.textContent =
        `Scenario: ${scenarioLabel} • Tick: ${this.tick} • Done: ${done}/${total} • Merge conflicts: ${this.conflicts}`;

      this.ui.agentList.innerHTML = this.agents.map(a => {
        const task = a.taskId ? this.tasks.find(t => t.id === a.taskId) : null;
        const state = a.state === "idle" ? "idle"
          : a.state === "work" ? `working (${a.stepsLeft})`
          : "merging";
        return `
          <div class="agentRow">
            <div class="agentRow__left">
              <div class="agentBadge">${a.id}</div>
              <div>
                <div><strong>Agent ${a.id}</strong></div>
                <div class="agentState">${state}</div>
              </div>
            </div>
            <div class="agentState">${task ? task.name : "—"}</div>
          </div>
        `;
      }).join("");

      this.ui.eventLog.innerHTML = this.events.slice().reverse().map(l => `<div class="logLine">${escapeHtml(l)}</div>`).join("");
    }
  }

  const sim = new Simulator();

  // Wire UI elements
  const scenarioSelect = $("#scenarioSelect");
  const agentsRange = $("#agentsRange");
  const agentsValue = $("#agentsValue");
  const conflictRange = $("#conflictRange");
  const conflictValue = $("#conflictValue");

  const btnStart = $("#btnStart");
  const btnStep = $("#btnStep");
  const btnReset = $("#btnReset");

  sim.attachUI({
    progressBar: $("#progressBar"),
    simStats: $("#simStats"),
    agentList: $("#agentList"),
    eventLog: $("#eventLog")
  });

  function applyConfig(){
    const scenario = scenarioSelect ? scenarioSelect.value : "tests";
    const agentCount = agentsRange ? parseInt(agentsRange.value,10) : 8;
    const conflictRate = conflictRange ? parseInt(conflictRange.value,10)/100 : 0.15;
    sim.stop();
    sim.configure({scenario, agentCount, conflictRate});
    updateLabels();
  }

  function updateLabels(){
    if (agentsValue && agentsRange) agentsValue.textContent = agentsRange.value;
    if (conflictValue && conflictRange) conflictValue.textContent = conflictRange.value + "%";
  }

  if (scenarioSelect) scenarioSelect.addEventListener("change", applyConfig);
  if (agentsRange) agentsRange.addEventListener("input", () => { updateLabels(); });
  if (agentsRange) agentsRange.addEventListener("change", applyConfig);
  if (conflictRange) conflictRange.addEventListener("input", () => { updateLabels(); });
  if (conflictRange) conflictRange.addEventListener("change", applyConfig);

  if (btnStart){
    btnStart.addEventListener("click", () => {
      if (sim.running){
        sim.stop();
        btnStart.textContent = "Start";
      } else {
        sim.start();
        btnStart.textContent = "Pause";
      }
    });
  }

  if (btnStep){
    btnStep.addEventListener("click", () => {
      if (sim.running) return;
      sim.step();
    });
  }

  if (btnReset){
    btnReset.addEventListener("click", () => {
      sim.stop();
      btnStart.textContent = "Start";
      sim.reset();
      applyConfig();
    });
  }

  updateLabels();
  applyConfig();
})();
