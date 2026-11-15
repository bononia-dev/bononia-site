(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches

  function hyphae() {
    const cv = document.getElementById('hyphae')
    if (!cv) return
    const ctx = cv.getContext('2d')
    const hero = cv.parentElement
    const LIFE = 420
    const BINS = 8
    const MAX_TIPS = 30
    let w = 0
    let h = 0
    let tick = 0
    let segs = []
    let tips = []
    let nodes = []
    let visible = true
    let raf = 0
    const ptr = { x: -1, y: -1, on: false }

    const rnd = (a, b) => a + Math.random() * (b - a)

    function resize() {
      const dpr = Math.min(devicePixelRatio || 1, 2)
      w = hero.clientWidth
      h = hero.clientHeight
      cv.width = w * dpr
      cv.height = h * dpr
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.lineCap = 'round'
    }

    function spawn(x, y, a, gen) {
      tips.push({ x, y, a, gen, life: rnd(70, 190) / (1 + gen * 0.25) })
    }

    function seed(x, y) {
      if (x === undefined) {
        const side = Math.floor(rnd(0, 4))
        x = side === 1 ? w + 4 : side === 3 ? -4 : rnd(0, w)
        y = side === 0 ? -4 : side === 2 ? h + 4 : rnd(0, h)
      }
      const base = Math.atan2(h / 2 - y, w / 2 - x)
      const n = Math.floor(rnd(2, 4))
      for (let i = 0; i < n; i++) spawn(x, y, base + rnd(-0.9, 0.9), 0)
      nodes.push({ x, y, t: tick })
    }

    function burst(x, y) {
      const n = 7
      const off = rnd(0, Math.PI * 2)
      for (let i = 0; i < n; i++) spawn(x, y, off + (i / n) * Math.PI * 2, 1)
      nodes.push({ x, y, t: tick })
    }

    function grow() {
      tick++
      const next = []
      for (const t of tips) {
        t.a += rnd(-0.22, 0.22)
        if (ptr.on) {
          const dx = ptr.x - t.x
          const dy = ptr.y - t.y
          const d = Math.hypot(dx, dy)
          if (d < 240 && d > 12) {
            let diff = Math.atan2(dy, dx) - t.a
            diff = Math.atan2(Math.sin(diff), Math.cos(diff))
            t.a += diff * 0.06
          }
        }
        const len = 2.6
        const nx = t.x + Math.cos(t.a) * len
        const ny = t.y + Math.sin(t.a) * len
        segs.push({ x1: t.x, y1: t.y, x2: nx, y2: ny, t: tick, thick: t.gen < 2 })
        t.x = nx
        t.y = ny
        t.life--
        if (t.gen < 5 && next.length < MAX_TIPS && Math.random() < 0.03) {
          spawn(nx, ny, t.a + rnd(0.35, 1) * (Math.random() < 0.5 ? -1 : 1), t.gen + 1)
          nodes.push({ x: nx, y: ny, t: tick })
        }
        if (t.life > 0 && nx > -30 && nx < w + 30 && ny > -30 && ny < h + 30) next.push(t)
        else nodes.push({ x: nx, y: ny, t: tick })
      }
      tips = next
      if (tips.length < MAX_TIPS * 0.4) seed()
    }

    function alpha(age) {
      return Math.min(1, age * 14) * Math.pow(1 - age, 1.6)
    }

    function draw(still) {
      ctx.clearRect(0, 0, w, h)
      const thin = Array.from({ length: BINS }, () => [])
      const thick = Array.from({ length: BINS }, () => [])
      const keep = []
      for (const s of segs) {
        const age = still ? 0.25 : (tick - s.t) / LIFE
        if (age >= 1) continue
        keep.push(s)
        const b = Math.min(BINS - 1, Math.floor(alpha(age) * BINS))
        ;(s.thick ? thick : thin)[b].push(s)
      }
      segs = keep
      for (let b = 0; b < BINS; b++) {
        const a = (b + 0.5) / BINS
        for (const [list, lw, mul] of [[thin[b], 0.8, 0.5], [thick[b], 1.5, 0.75]]) {
          if (!list.length) continue
          ctx.beginPath()
          for (const s of list) {
            ctx.moveTo(s.x1, s.y1)
            ctx.lineTo(s.x2, s.y2)
          }
          ctx.lineWidth = lw
          ctx.strokeStyle = `rgba(111, 208, 156, ${(a * mul).toFixed(3)})`
          ctx.stroke()
        }
      }
      const live = []
      for (const n of nodes) {
        const age = still ? 0.25 : (tick - n.t) / LIFE
        if (age >= 1) continue
        live.push(n)
        ctx.beginPath()
        ctx.arc(n.x, n.y, 1.9, 0, Math.PI * 2)
        ctx.fillStyle = `rgba(165, 240, 198, ${(alpha(age) * 0.8).toFixed(3)})`
        ctx.fill()
      }
      nodes = live
      if (still) return
      for (const t of tips) {
        ctx.beginPath()
        ctx.arc(t.x, t.y, 1.6, 0, Math.PI * 2)
        ctx.fillStyle = t.gen === 0 ? 'rgba(224, 176, 80, 0.95)' : 'rgba(165, 240, 198, 0.95)'
        ctx.fill()
      }
    }

    let frame = 0
    function loop() {
      raf = 0
      if (!visible || document.hidden) return
      if (++frame % 2 === 0) {
        grow()
        draw(false)
      }
      raf = requestAnimationFrame(loop)
    }
    function start() {
      if (!raf && !reduced) raf = requestAnimationFrame(loop)
    }

    function still() {
      segs = []
      tips = []
      nodes = []
      for (let i = 0; i < 9; i++) seed()
      for (let i = 0; i < 260; i++) grow()
      draw(true)
    }

    resize()
    if (reduced) {
      still()
      addEventListener('resize', () => {
        resize()
        still()
      })
      return
    }

    for (let i = 0; i < 5; i++) seed()
    for (let i = 0; i < 120; i++) grow()

    addEventListener('resize', resize)
    hero.addEventListener('pointermove', (e) => {
      const r = cv.getBoundingClientRect()
      ptr.x = e.clientX - r.left
      ptr.y = e.clientY - r.top
      ptr.on = true
    })
    hero.addEventListener('pointerleave', () => (ptr.on = false))
    hero.addEventListener('pointerdown', (e) => {
      if (e.target.closest('a, button, code')) return
      const r = cv.getBoundingClientRect()
      burst(e.clientX - r.left, e.clientY - r.top)
    })
    new IntersectionObserver(([e]) => {
      visible = e.isIntersecting
      if (visible) start()
    }).observe(hero)
    document.addEventListener('visibilitychange', start)
    start()
  }

  function reveal() {
    const els = document.querySelectorAll('.reveal')
    if (reduced || !('IntersectionObserver' in window)) {
      els.forEach((el) => el.classList.add('in'))
      return
    }
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue
          e.target.classList.add('in')
          io.unobserve(e.target)
        }
      },
      { rootMargin: '0px 0px -8% 0px' },
    )
    els.forEach((el) => io.observe(el))
  }

  function copy() {
    document.querySelectorAll('[data-copy]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const text = document.getElementById(btn.dataset.copy).textContent
        try {
          await navigator.clipboard.writeText(text)
          btn.textContent = 'copied'
          btn.classList.add('done')
        } catch {
          btn.textContent = 'select it'
        }
        setTimeout(() => {
          btn.textContent = 'copy'
          btn.classList.remove('done')
        }, 1600)
      })
    })
  }

  function cert() {
    const range = document.getElementById('remain')
    if (!range) return
    const out = document.getElementById('remain-out')
    const bar = document.getElementById('cert-bar')
    const text = document.getElementById('cert-text')
    function update() {
      const left = Number(range.value)
      const life = Math.min(8, left)
      out.textContent = `${left} h`
      bar.style.width = `${(life / 8) * 100}%`
      bar.classList.toggle('short', life < 8)
      if (left === 0) text.textContent = 'The project has ended. Certificates have expired and no new ones are issued.'
      else if (life < 8) text.textContent = `The certificate is valid for ${life} h. It is cut at the project end, not at the usual 8 h.`
      else text.textContent = 'The certificate is valid for 8 h. mycelium connect renews it while it runs.'
    }
    range.addEventListener('input', update)
    update()
  }

  function terminal() {
    const body = document.getElementById('term-body')
    if (!body) return
    const tabs = [...document.querySelectorAll('.tabs [data-tab]')]
    const scripts = {
      server: [
        ['$', 'curl -fsSL https://github.com/mycelium-rs/mycelium/releases/latest/download/install-server.sh | sudo sh'],
        ['', '', 'detects 10.0.0.5, self-signed certificate, starts mycelium-server.service'],
        ['', '', 'prints the admin password and a one-time command for your laptop:'],
        ['$', 'curl -fsSLk --pinnedpubkey sha256//... https://10.0.0.5:8443/download/install-client.sh | sh -s -- --url https://10.0.0.5:8443 --fingerprint 3f1c... --pair mycp_...', 'on your laptop: installs, pairs, asks for a new admin password'],
      ],
      admin: [
        ['$', 'mycelium project create acme-q4 --ends 2026-12-01 --scope 10.10.0.0/24'],
        ['$', 'mycelium user create alice --role tester', 'prompts for alice\'s password'],
        ['$', 'mycelium project member acme-q4 alice --role tester', 'prints alice\'s install command'],
        ['$', 'mycelium join-token -p acme-q4', 'prints the machine install command'],
      ],
      machine: [
        ['#', 'curl -fsSL https://<server>/install.sh | sh -s -- --url https://<server> --token mycj_...'],
        ['', '', 'checks the binary against SHA256SUMS, joins, starts mycelium-agent.service'],
        ['', '', 'from now on the agent polls the server and applies the project\'s state'],
        ['$', 'mycelium machines', 'on the admin\'s laptop: status and enforcement'],
      ],
      tester: [
        ['$', 'curl -fsSL https://<server>/download/install-client.sh | sh -s -- --url https://<server> --login'],
        ['$', 'mycelium connect acme-q4', 'keep it running; it renews the certificate'],
        ['$', 'ssh acme-q4-kali-1', 'host aliases are in ~/.ssh/mycelium/config'],
        ['$', 'scp acme-q4-kali-1:scan.xml .', 'scp, rsync and friends just work'],
      ],
      harness: [
        ['$', 'mycelium init --refresh', 'AGENTS.md section: machines, commands, web services'],
        ['$', 'mycelium skill install', '.agents/skills and .claude/skills'],
        ['$', 'mycelium caps kali-1 --json', 'what the harness may run there'],
        ['$', 'mycelium exec acme-q4-kali-1 -- nmap -sV 10.10.0.5', 'logged in .mycelium/audit.jsonl'],
      ],
      archive: [
        ['$', 'mycelium sync acme-q4-kali-1', 'copy loot into the workspace first'],
        ['$', 'mycelium project archive acme-q4', 'writes the setup document'],
        ['', '', 'agents delete users, sudoers, sshd, nftables, the profile, apps, loot'],
        ['', '', 'and then themselves'],
      ],
    }
    let run = 0
    let started = false

    function line([prompt, cmd, note]) {
      const row = document.createElement('div')
      if (prompt) {
        const p = document.createElement('span')
        p.className = prompt === '#' ? 'p root' : 'p'
        p.textContent = prompt + ' '
        row.append(p)
      }
      const c = document.createElement('span')
      row.append(c)
      const n = document.createElement('span')
      n.className = 'c'
      row.append(n)
      return { row, c, n, cmd, note: note ? (cmd ? '   # ' : '# ') + note : '' }
    }

    const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

    async function play(name, typed) {
      const id = ++run
      body.textContent = ''
      const cursor = document.createElement('span')
      cursor.className = 'cursor'
      for (const item of scripts[name]) {
        const l = line(item)
        body.append(l.row)
        if (!typed) {
          l.c.textContent = l.cmd
          l.n.textContent = l.note
          continue
        }
        l.row.append(cursor)
        l.c.after(cursor)
        for (let i = 1; i <= l.cmd.length; i++) {
          l.c.textContent = l.cmd.slice(0, i)
          await sleep(9 + Math.random() * 16)
          if (id !== run) return
        }
        l.n.textContent = l.note
        await sleep(l.cmd ? 320 : 160)
        if (id !== run) return
      }
      if (typed) body.lastChild.append(cursor)
    }

    function select(name, typed) {
      tabs.forEach((t) => t.setAttribute('aria-selected', String(t.dataset.tab === name)))
      play(name, typed && !reduced)
    }

    tabs.forEach((t, i) => {
      t.addEventListener('click', () => {
        started = true
        select(t.dataset.tab, true)
      })
      t.addEventListener('keydown', (e) => {
        if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return
        const next = tabs[(i + (e.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length]
        next.focus()
        next.click()
      })
    })

    select('server', false)
    if (reduced || !('IntersectionObserver' in window)) return
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return
        io.disconnect()
        if (!started) select('server', true)
      },
      { threshold: 0.5 },
    )
    io.observe(body)
  }

  hyphae()
  reveal()
  copy()
  cert()
  terminal()
})()
