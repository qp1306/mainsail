// Input shaper responses, ported from Klipper (klippy/extras/shaper_defs.py and shaper_calibrate.py).
// Klipper's calibration_data CSV only holds the shaper columns for the first few rows, so the page works the curves
// out itself: for each shaper tuned to its fitted frequency, how much of a vibration at each test frequency is left
// (1 = all of it, 0 = none). Like Klipper, the worst case over a few damping ratios is used.

type Shaper = [number[], number[]] // amplitudes, times

const VIBRATION_REDUCTION = 20
const DEFAULT_DAMPING_RATIO = 0.1
const TEST_DAMPING_RATIOS = [0.075, 0.1, 0.15]

function zv(f: number, z: number): Shaper {
    const df = Math.sqrt(1 - z * z)
    const K = Math.exp((-z * Math.PI) / df)
    const td = 1 / (f * df)

    return [
        [1, K],
        [0, 0.5 * td],
    ]
}

function zvd(f: number, z: number): Shaper {
    const df = Math.sqrt(1 - z * z)
    const K = Math.exp((-z * Math.PI) / df)
    const td = 1 / (f * df)

    return [
        [1, 2 * K, K * K],
        [0, 0.5 * td, td],
    ]
}

// MZV with Klipper's default n = 3, t = 0.75
function mzv(f: number, z: number): Shaper {
    const df = Math.sqrt(1 - z * z)
    const K = Math.exp((-0.75 * Math.PI * z) / df)
    const td = 1 / (f * df)
    const a1 = 1 - 1 / Math.sqrt(2)

    return [
        [a1, (Math.sqrt(2) - 1) * K, a1 * K * K],
        [0, 0.375 * td, 0.75 * td],
    ]
}

function ei(f: number, z: number): Shaper {
    const v = 1 / VIBRATION_REDUCTION
    const df = Math.sqrt(1 - z * z)
    const td = 1 / (f * df)
    const d = z

    const a1 = 0.24968 + 0.24961 * v + (0.80008 + 1.23328 * v + (0.49599 + 3.17316 * v) * d) * d
    const a3 = 0.25149 + 0.21474 * v + (-0.83249 + 1.41498 * v + (0.85181 - 4.90094 * v) * d) * d
    const a2 = 1 - a1 - a3
    const t2 =
        0.4999 +
        ((0.46159 + 8.57843 * v) * v +
            ((4.26169 - 108.644 * v) * v + (1.75601 + 336.989 * v) * v * d) * d) *
            d

    return [
        [a1, a2, a3],
        [0, t2 * td, td],
    ]
}

function fromExpansion(f: number, z: number, t: number[][], a: number[][]): Shaper {
    const tau = 1 / f
    const T: number[] = []
    const A: number[] = []
    const k = a[0].length

    for (let i = 0; i < a.length; i++) {
        let u = t[i][k - 1]
        let v = a[i][k - 1]
        for (let j = 0; j < k - 1; j++) {
            u = u * z + t[i][k - j - 2]
            v = v * z + a[i][k - j - 2]
        }
        T.push(u * tau)
        A.push(v)
    }

    return [A, T]
}

function hump2(f: number, z: number): Shaper {
    const t = [
        [0, 0, 0, 0],
        [0.4989, 0.1627, -0.54262, 6.1618],
        [0.99748, 0.18382, -1.5827, 8.1712],
        [1.4992, -0.09297, -0.28338, 1.8571],
    ]
    const a = [
        [0.16054, 0.76699, 2.2656, -1.2275],
        [0.33911, 0.45081, -2.5808, 1.7365],
        [0.34089, -0.61533, -0.68765, 0.42261],
        [0.15997, -0.60246, 1.0028, -0.93145],
    ]

    return fromExpansion(f, z, t, a)
}

function hump3(f: number, z: number): Shaper {
    const t = [
        [0, 0, 0, 0],
        [0.49974, 0.23834, 0.44559, 12.472],
        [0.99849, 0.29808, -2.3646, 23.399],
        [1.4987, 0.10306, -2.0139, 17.032],
        [1.9996, -0.28231, 0.61536, 5.4045],
    ]
    const a = [
        [0.11275, 0.76632, 3.2916, -1.4438],
        [0.23698, 0.61164, -2.5785, 4.8522],
        [0.30008, -0.19062, -2.1456, 0.13744],
        [0.23775, -0.73297, 0.46885, -2.0865],
        [0.11244, -0.45439, 0.96382, -1.46],
    ]

    return fromExpansion(f, z, t, a)
}

const DEFS: Record<string, (f: number, z: number) => Shaper> = {
    zv,
    zvd,
    mzv,
    ei,
    '2hump_ei': hump2,
    '3hump_ei': hump3,
}

// remaining vibration (0..1) at each test frequency for the shaper `name` tuned to `freq` Hz
export function shaperResponse(name: string, freq: number, testFreqs: number[]): number[] {
    const make = DEFS[name]
    if (!make || !(freq > 0)) return testFreqs.map(() => 1)

    const [A, T] = make(freq, DEFAULT_DAMPING_RATIO)
    const last = T[T.length - 1]
    const inv = 1 / A.reduce((sum, a) => sum + a, 0)

    return testFreqs.map((f) => {
        let best = 0
        for (const z of TEST_DAMPING_RATIOS) {
            const w = 2 * Math.PI * f
            const damping = z * w
            const wd = w * Math.sqrt(1 - z * z)
            let s = 0
            let c = 0
            for (let i = 0; i < A.length; i++) {
                const weight = A[i] * Math.exp(-damping * (last - T[i]))
                s += weight * Math.sin(wd * T[i])
                c += weight * Math.cos(wd * T[i])
            }
            best = Math.max(best, Math.sqrt(s * s + c * c) * inv)
        }

        return best
    })
}
