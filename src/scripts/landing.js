(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches

  function torri() {
    const cv = document.getElementById('torri')
    if (!cv) return
    const ctx = cv.getContext('2d')
    const hero = cv.parentElement
    const countEl = document.getElementById('torri-count')
    const PORTICO = 34
    const MAX_ADDED = 40
    const GLOW = [246, 196, 120]
    const LAYERS = [
      { depth: 0.12, body: '#f4ddd5', win: null, gap: 52, min: 0.16, max: 0.4, s: 0.7 },
      { depth: 0.32, body: '#ecb9ae', win: '#d4968a', gap: 88, min: 0.18, max: 0.48, s: 0.9 },
      { depth: 0.7, body: '#df9184', win: '#b8665c', gap: 150, min: 0.2, max: 0.52, s: 1.1 },
    ]
    const TOPS = ['ghib', 'ghib', 'guelf', 'roof', 'flat', 'flat']
    let w = 0
    let h = 0
    let towers = []
    let birds = []
    let added = 0
    let visible = true
    let raf = 0
    let hover = null
    const ptr = { x: -1, y: -1, on: false, sx: 0.5 }

    const rnd = (a, b) => a + Math.random() * (b - a)
    const pick = (a) => a[Math.floor(Math.random() * a.length)]
    const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16))
    const mix = (a, b, t) => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * t)).join(',')})`
    const ease = (t) => 1 - Math.pow(1 - t, 3)
    const ground = () => h - PORTICO

    function tower(layer, rx, rh, extra = {}) {
      const L = LAYERS[layer]
      const tw = Math.round(rnd(16, 30) * L.s)
      const wins = []
      const n = Math.floor(rnd(2, 6))
      for (let i = 0; i < n; i++) wins.push({ fx: pick([-0.22, 0, 0.22]), fy: rnd(0.12, 0.88) })
      return { layer, rx, rh, w: tw, top: pick(TOPS), lean: rnd(-0.012, 0.012), wins, glow: 0, ring: 0, rise: 1, ...extra }
    }

    function centerDamp(rx) {
      return 0.4 + 0.6 * Math.min(1, Math.abs(rx - 0.5) * 2.2)
    }

    function build() {
      towers = []
      LAYERS.forEach((L, li) => {
        const n = Math.max(3, Math.round(w / L.gap))
        for (let i = 0; i < n; i++) {
          const rx = (i + rnd(0.1, 0.9)) / n
          towers.push(tower(li, rx, rnd(L.min, L.max) * centerDamp(rx)))
        }
      })
      const cx = w < 720 ? 0.82 : 0.8
      towers.push(tower(2, cx, 0.78, { w: 26, top: 'lantern', lean: 0, wins: [0.2, 0.38, 0.55, 0.72, 0.86].map((fy) => ({ fx: 0, fy })), name: 'Asinelli' }))
      towers.push(tower(2, cx - 40 / w, 0.42, { w: 25, top: 'flat', lean: -0.07, name: 'Garisenda' }))
      towers.sort((a, b) => a.layer - b.layer)
      birds = []
      const nb = w < 640 ? 8 : 14
      for (let i = 0; i < nb; i++) {
        birds.push({ x: rnd(0, w), y: rnd(h * 0.12, h * 0.5), vx: rnd(0.6, 1.4), vy: rnd(-0.3, 0.3), ph: rnd(0, 6.28), s: rnd(4.5, 7) })
      }
      added = 0
      count()
    }

    function count() {
      if (countEl) countEl.textContent = String(towers.length)
    }

    function resize() {
      const dpr = Math.min(devicePixelRatio || 1, 2)
      const nw = hero.clientWidth
      const changed = Math.abs(nw - w) > 80 || !towers.length
      w = nw
      h = hero.clientHeight
      cv.width = w * dpr
      cv.height = h * dpr
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      if (changed) build()
    }

    function offset(layer) {
      return -(ptr.sx - 0.5) * LAYERS[layer].depth * 60
    }

    function height(t) {
      const max = t.name === 'Asinelli' ? Math.min(t.rh * h, ground() - 96) : t.rh * h
      return max * ease(t.rise) + t.glow * 5 + Math.sin(t.ring * Math.PI) * 10
    }

    function crown(t, top, s) {
      const hw = t.w / 2
      if (t.top !== 'roof') ctx.fillRect(-hw - 1.5 * s, top - 2 * s, t.w + 3 * s, 3 * s)
      if (t.top === 'ghib' || t.top === 'guelf') {
        const n = Math.max(2, Math.round(t.w / 7))
        const mw = t.w / n
        const mh = 5.5 * s
        ctx.beginPath()
        for (let i = 0; i < n; i++) {
          const x0 = -hw + i * mw
          if (t.top === 'ghib') {
            ctx.moveTo(x0 + mw * 0.12, top - 2 * s)
            ctx.lineTo(x0 + mw * 0.12, top - 2 * s - mh)
            ctx.lineTo(x0 + mw * 0.5, top - 2 * s - mh * 0.5)
            ctx.lineTo(x0 + mw * 0.88, top - 2 * s - mh)
            ctx.lineTo(x0 + mw * 0.88, top - 2 * s)
          } else {
            ctx.rect(x0 + mw * 0.16, top - 2 * s - mh * 0.8, mw * 0.68, mh * 0.8)
          }
        }
        ctx.fill()
      } else if (t.top === 'roof') {
        ctx.beginPath()
        ctx.moveTo(-hw - 2.5 * s, top)
        ctx.lineTo(0, top - t.w * 0.38)
        ctx.lineTo(hw + 2.5 * s, top)
        ctx.fill()
      } else if (t.top === 'lantern') {
        const lw = t.w * 0.56
        const lh = t.w * 0.72
        ctx.fillRect(-lw / 2, top - 2 * s - lh, lw, lh)
        ctx.fillRect(-lw / 2 - 1.5 * s, top - 2 * s - lh - 2 * s, lw + 3 * s, 2.5 * s)
        ctx.beginPath()
        ctx.moveTo(-lw / 2, top - 4 * s - lh)
        ctx.lineTo(0, top - 4 * s - lh - lw * 0.7)
        ctx.lineTo(lw / 2, top - 4 * s - lh)
        ctx.fill()
        ctx.fillRect(-0.6, top - 4 * s - lh - lw * 0.7 - 7 * s, 1.2, 7 * s)
      }
    }

    function drawTower(t) {
      const L = LAYERS[t.layer]
      const hh = height(t)
      if (hh < 1) return
      ctx.save()
      ctx.translate(t.rx * w + offset(t.layer), ground() + 1)
      ctx.rotate(t.lean)
      ctx.fillStyle = L.body
      ctx.fillRect(-t.w / 2, -hh, t.w, hh)
      crown(t, -hh, L.s)
      if (L.win) {
        const glow = Math.min(1, t.glow + t.ring)
        ctx.fillStyle = glow > 0.01 ? mix(hex(L.win), GLOW, glow) : L.win
        const ww = 2.4 * L.s
        const wh = 6.5 * L.s
        for (const p of t.wins) {
          const y = -hh * p.fy
          if (-y > hh - 10) continue
          ctx.beginPath()
          ctx.roundRect(p.fx * t.w - ww / 2, y - wh, ww, wh, [ww / 2, ww / 2, 0, 0])
          ctx.fill()
        }
      }
      ctx.restore()
    }

    function drawSun() {
      const x = w * 0.16 + offset(0) * 0.5
      const y = h * 0.3
      const r = Math.min(w, h) * 0.16
      const g = ctx.createRadialGradient(x, y, 0, x, y, r * 2.2)
      g.addColorStop(0, 'rgba(250, 214, 170, 0.75)')
      g.addColorStop(0.4, 'rgba(248, 208, 182, 0.35)')
      g.addColorStop(1, 'rgba(248, 208, 182, 0)')
      ctx.fillStyle = g
      ctx.fillRect(x - r * 2.2, y - r * 2.2, r * 4.4, r * 4.4)
    }

    function drawPortico() {
      const y = ground()
      const ox = offset(2) * 1.3
      ctx.fillStyle = '#d48578'
      ctx.fillRect(0, y, w, PORTICO)
      ctx.fillStyle = '#c97467'
      ctx.fillRect(0, y, w, 3)
      ctx.fillStyle = '#b5645a'
      const step = 34
      const aw = 24
      const start = (((ox % step) + step) % step) - step
      for (let x = start; x < w + step; x += step) {
        ctx.beginPath()
        ctx.moveTo(x, y + PORTICO)
        ctx.lineTo(x, y + 6 + aw / 2)
        ctx.arc(x + aw / 2, y + 6 + aw / 2, aw / 2, Math.PI, 0)
        ctx.lineTo(x + aw, y + PORTICO)
        ctx.fill()
      }
    }

    function drawBirds(t) {
      ctx.strokeStyle = 'rgba(110, 58, 52, 0.62)'
      ctx.lineWidth = 1.4
      ctx.lineCap = 'round'
      ctx.beginPath()
      for (const b of birds) {
        const f = Math.sin(t * 0.18 + b.ph)
        const s = b.s
        ctx.moveTo(b.x - s, b.y - s * 0.45 * f)
        ctx.quadraticCurveTo(b.x - s * 0.4, b.y - s * 0.15, b.x, b.y)
        ctx.quadraticCurveTo(b.x + s * 0.4, b.y - s * 0.15, b.x + s, b.y - s * 0.45 * f)
      }
      ctx.stroke()
    }

    function stepBirds() {
      let cx = 0
      let cy = 0
      for (const b of birds) {
        cx += b.x
        cy += b.y
      }
      cx /= birds.length
      cy /= birds.length
      for (const b of birds) {
        b.vx += (cx - b.x) * 0.00004 + rnd(-0.04, 0.04)
        b.vy += (cy - b.y) * 0.00008 + rnd(-0.05, 0.05)
        if (ptr.on) {
          const dx = b.x - ptr.x
          const dy = b.y - ptr.y
          const d = Math.hypot(dx, dy)
          if (d < 130 && d > 1) {
            b.vx += (dx / d) * 0.35
            b.vy += (dy / d) * 0.35
          }
        }
        if (b.y < h * 0.1) b.vy += 0.05
        if (b.y > h * 0.55) b.vy -= 0.05
        b.vx += (1.1 - b.vx) * 0.01
        const sp = Math.hypot(b.vx, b.vy)
        if (sp > 4) {
          b.vx *= 4 / sp
          b.vy *= 4 / sp
        }
        b.x += b.vx
        b.y += b.vy
        if (b.x > w + 20) b.x = -20
        if (b.x < -20) b.x = w + 20
      }
    }

    function scatter(x, y) {
      for (const b of birds) {
        const dx = b.x - x
        const dy = b.y - y
        const d = Math.hypot(dx, dy) || 1
        if (d < 260) {
          b.vx += (dx / d) * 3
          b.vy += (dy / d) * 3
        }
      }
    }

    function hit(x, y) {
      for (let i = towers.length - 1; i >= 0; i--) {
        const t = towers[i]
        const tx = t.rx * w + offset(t.layer)
        if (Math.abs(x - tx) <= t.w / 2 + 3 && y >= ground() - height(t) - 12 * LAYERS[t.layer].s && y <= ground()) return t
      }
      return null
    }

    function raise(x) {
      const layer = Math.random() < 0.6 ? 1 : 2
      const rx = (x - offset(layer)) / w
      const t = tower(layer, rx, rnd(LAYERS[layer].min, LAYERS[layer].max), { rise: reduced ? 1 : 0, mine: true })
      const idx = towers.findIndex((o) => o.layer > layer)
      towers.splice(idx < 0 ? towers.length : idx, 0, t)
      if (++added > MAX_ADDED) {
        const old = towers.findIndex((o) => o.mine)
        towers.splice(old, 1)
        added--
      }
      count()
    }

    let frame = 0
    let drawn = false
    function render(still) {
      ctx.clearRect(0, 0, w, h)
      drawSun()
      for (const t of towers) {
        if (t.layer === 2 && !drawn) {
          drawBirds(still ? 0 : frame)
          drawn = true
        }
        drawTower(t)
      }
      if (!drawn) drawBirds(frame)
      drawn = false
      drawPortico()
    }

    function update() {
      ptr.sx += ((ptr.on ? ptr.x / w : 0.5) - ptr.sx) * 0.05
      for (const t of towers) {
        const target = t === hover ? 1 : 0
        t.glow += (target - t.glow) * 0.12
        if (t.rise < 1) t.rise = Math.min(1, t.rise + 0.022)
        if (t.ring > 0) t.ring = Math.max(0, t.ring - 0.025)
      }
      stepBirds()
    }

    function loop() {
      raf = 0
      if (!visible || document.hidden) return
      frame++
      update()
      render(false)
      raf = requestAnimationFrame(loop)
    }
    function start() {
      if (!raf && !reduced) raf = requestAnimationFrame(loop)
    }

    function still() {
      for (const t of towers) t.glow = t === hover ? 1 : 0
      render(true)
    }

    function local(e) {
      const r = cv.getBoundingClientRect()
      return [e.clientX - r.left, e.clientY - r.top]
    }

    resize()
    addEventListener('resize', () => {
      resize()
      if (reduced) still()
    })
    hero.addEventListener('pointermove', (e) => {
      ;[ptr.x, ptr.y] = local(e)
      ptr.on = true
      const over = e.target.closest('a, button, code, .oneliner') ? null : hit(ptr.x, ptr.y)
      hero.classList.toggle('on-tower', !!over)
      if (over !== hover) {
        hover = over
        if (reduced) still()
      }
    })
    hero.addEventListener('pointerleave', () => {
      ptr.on = false
      hover = null
      hero.classList.remove('on-tower')
      if (reduced) still()
    })
    hero.addEventListener('pointerdown', (e) => {
      if (e.target.closest('a, button, code, .oneliner, p, h1')) return
      const [x, y] = local(e)
      const t = hit(x, y)
      if (t) t.ring = 1
      else if (y < ground()) raise(x)
      scatter(x, y)
      if (reduced) still()
    })

    if (reduced) {
      still()
      return
    }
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
      else text.textContent = 'The certificate is valid for 8 h. bononia connect renews it while it runs.'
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
        ['$', 'curl -fsSL https://github.com/bononia-dev/bononia-main/releases/latest/download/install-server.sh | sudo sh'],
        ['', '', 'detects 10.0.0.5, self-signed certificate, starts bononia-server.service'],
        ['', '', 'prints the admin password and a one-time command for your laptop:'],
        ['$', 'curl -fsSLk --pinnedpubkey sha256//... https://10.0.0.5:8443/download/install-client.sh | sh -s -- --url https://10.0.0.5:8443 --fingerprint 3f1c... --pair bonp_...', 'on your laptop: installs, pairs, asks for a new admin password'],
      ],
      admin: [
        ['$', 'bononia project create acme-q4 --ends 2026-12-01 --scope 10.10.0.0/24'],
        ['$', 'bononia user create alice --pair -p acme-q4', 'adds alice and prints her one-time setup command, no password'],
        ['$', 'bononia join-token -p acme-q4', 'prints the machine install command'],
      ],
      machine: [
        ['#', 'curl -fsSL https://<server>/install.sh | sh -s -- --url https://<server> --token bonj_...'],
        ['', '', 'checks bononia-agent against SHA256SUMS, joins, starts bononia-agent.service'],
        ['', '', 'from now on the agent polls the server and applies the project\'s state'],
        ['$', 'bononia machines', 'on the admin\'s laptop: status and enforcement'],
      ],
      tester: [
        ['$', 'curl -fsSL https://<server>/download/install-client.sh | sh -s -- --url https://<server> --project acme-q4 --pair bonp_...', 'installs and logs in, no password'],
        ['$', 'bononia ssh lab-1', 'starts connect in the background, opens a shell'],
        ['$', 'scp acme-q4-lab-1:results.xml .', 'scp, rsync and friends just work'],
      ],
      harness: [
        ['$', 'bononia init acme-q4 -w acme-q4 && cd acme-q4', 'workspace: AGENTS.md section and skills'],
        ['$', 'bononia up', 'connects in the background'],
        ['$', 'claude', 'or any other harness'],
        ['', '', 'the harness runs bononia exec, run, sync and forward; all logged in .bononia/audit.jsonl'],
      ],
      archive: [
        ['$', 'bononia sync acme-q4-lab-1', 'copy results into the workspace first'],
        ['$', 'bononia project archive acme-q4', 'writes the setup document'],
        ['', '', 'agents delete users, sudoers, sshd, nftables, the profile, apps, results'],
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

  torri()
  reveal()
  copy()
  cert()
  terminal()
})()
