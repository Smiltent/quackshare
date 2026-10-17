
const css = getComputedStyle(document.documentElement)
const bg = document.getElementById("bg")
const canvas = bg.getContext("2d")

let width = 0
let height = 0
let mouse = { x: -1e4, y: -1e4 }

const hex2rgb = (hex) => {
    const n = parseInt(hex.trim().slice(1), 16)
    return [n >> 16, (n >> 8) & 255, n & 255]
}

const resize = () => {
    width = bg.width = innerWidth
    height = bg.height = innerHeight
}

const pallete = [css.getPropertyValue("--primary"), css.getPropertyValue("--text")]
    .map(hex2rgb)

const dots = Array.from({ length: 40 }, () => ({
    x: Math.random(),
    y: Math.random(),
    vx: (Math.random() - 0.5) * 0.0004,
    vy: (Math.random() - 0.5) * 0.0004,
    rad: 20 + Math.random() * 40,
    o: 0,
    color: pallete[Math.random() * pallete.length | 0]
}))

addEventListener("resize", resize)
resize()

addEventListener("mouseleave", () => { mouse.x = mouse.y = -1e4 })
addEventListener("mousemove", (e) => { 
    mouse.x = e.clientX
    mouse.y = e.clientY
})

;(function loop() {
    canvas.clearRect(0, 0, width, height)

    for (const dot of dots) {
        dot.x = (dot.x + dot.vx + 1) % 1
        dot.y = (dot.y + dot.vy + 1) % 1

        const px = dot.x * width
        const py = dot.y * height

        const distance = Math.hypot(px - mouse.x, py - mouse.y)
        dot.o += ((distance < 150 ? 0.5 : 0.12) - dot.o) * 0.08

        canvas.beginPath()
        canvas.arc(px, py, dot.rad, 0, 7)
        canvas.fillStyle = `rgba(${dot.color}, ${dot.o})`
        canvas.fill()
    }
    
    requestAnimationFrame(loop)
})()