<template>
    <div class="cxm-shp">
        <!-- what is active now, and the one button -->
        <div class="cxm-shp-top">
            <div class="cxm-shp-facts">
                <div class="cxm-shp-fact">
                    <span class="cxm-shp-lbl">On the carriage</span>
                    <span class="cxm-shp-val">{{ cxmCarriageText }}</span>
                </div>
                <div class="cxm-shp-fact">
                    <span class="cxm-shp-lbl">Active shaper X</span>
                    <span class="cxm-shp-val">{{ activeShaper('x') }}</span>
                </div>
                <div class="cxm-shp-fact">
                    <span class="cxm-shp-lbl">Active shaper Y</span>
                    <span class="cxm-shp-val">{{ activeShaper('y') }}</span>
                </div>
            </div>
            <div class="cxm-shp-actions">
                <button type="button" class="cxm-btn cxm-btn-main" :disabled="!canRun" @click="askRun">
                    {{ running ? 'Measuring…' : 'Measure and recommend' }}
                </button>
            </div>
        </div>

        <div v-if="blocked" class="cxm-shp-warn">{{ blocked }}</div>

        <div v-if="running" class="cxm-shp-run">
            <div class="cxm-shp-run-title">{{ progressTitle }}</div>
            <div class="cxm-shp-run-sub">
                The toolhead shakes along X, then Y. It is loud and takes a few minutes. Keep the bed clear.
            </div>
            <div v-if="lastLine" class="cxm-shp-run-line">{{ lastLine }}</div>
        </div>

        <div v-if="error" class="cxm-shp-error">{{ error }}</div>

        <!-- results -->
        <template v-if="!running && hasResults">
            <div class="cxm-shp-result-head">
                Result measured with {{ measuredWith }}
                <span class="cxm-shp-small">· the recommended shapers are already active until Klipper restarts</span>
            </div>

            <div v-for="axis in axes" :key="axis" class="cxm-shp-card">
                <div class="cxm-shp-card-head">
                    <div class="cxm-shp-axis">{{ axis.toUpperCase() }} axis</div>
                    <div v-if="recommended[axis]" class="cxm-shp-rec">
                        <span class="cxm-shp-rec-lbl">Recommended</span>
                        <span class="cxm-shp-rec-val">
                            {{ recommended[axis].type }} at {{ recommended[axis].freq.toFixed(1) }} Hz
                        </span>
                    </div>
                </div>

                <template v-if="data[axis]">
                    <svg
                        :viewBox="'0 0 ' + W + ' ' + H"
                        class="cxm-shp-chart"
                        preserveAspectRatio="xMidYMid meet"
                        role="img"
                        :aria-label="axis.toUpperCase() + ' axis resonance graph'">
                        <rect x="0" y="0" :width="W" :height="H" fill="#0f1420" rx="8" />
                        <g v-for="t in chart(axis).ticks" :key="'t' + t.f">
                            <line :x1="t.x" :y1="PT" :x2="t.x" :y2="H - PB" stroke="#232c40" stroke-width="1" />
                            <text :x="t.x" :y="H - 8" text-anchor="middle" fill="#8a94a8" font-size="12">
                                {{ t.f }}
                            </text>
                        </g>
                        <text :x="W - PR" :y="H - 8" text-anchor="end" fill="#8a94a8" font-size="12">Hz</text>
                        <path :d="chart(axis).area" fill="rgba(255, 138, 31, 0.22)" />
                        <path :d="chart(axis).psd" fill="none" stroke="#ff8a1f" stroke-width="2" />
                        <path
                            v-for="line in chart(axis).shapers"
                            :key="line.name"
                            :d="line.path"
                            fill="none"
                            :stroke="line.color"
                            :stroke-width="line.best ? 2.5 : 1.3"
                            stroke-dasharray="3 3"
                            :opacity="line.best ? 1 : 0.6" />
                        <path
                            v-if="chart(axis).after"
                            :d="chart(axis).after"
                            fill="none"
                            stroke="#3ddc84"
                            stroke-width="2.5" />
                        <g v-if="chart(axis).mark !== null">
                            <line
                                :x1="chart(axis).mark"
                                :y1="PT"
                                :x2="chart(axis).mark"
                                :y2="H - PB"
                                stroke="#3ddc84"
                                stroke-width="2"
                                stroke-dasharray="6 4" />
                            <text
                                :x="chart(axis).mark + 6"
                                :y="PT + 14"
                                fill="#3ddc84"
                                font-size="13"
                                font-weight="700">
                                {{ recommended[axis] ? recommended[axis].freq.toFixed(1) + ' Hz' : '' }}
                            </text>
                        </g>
                    </svg>
                    <div class="cxm-shp-legend">
                        <span class="cxm-shp-key"><i style="background: #ff8a1f" />Vibration of the axis</span>
                        <span v-if="chart(axis).after" class="cxm-shp-key">
                            <i style="background: #3ddc84" />After the recommended shaper
                        </span>
                        <span v-for="line in chart(axis).shapers" :key="line.name" class="cxm-shp-key">
                            <i :style="{ background: line.color }" />
                            {{ line.name }} reduction{{ line.best ? ' (recommended)' : '' }}
                        </span>
                    </div>
                </template>
                <div v-else class="cxm-shp-small mb-2">
                    The graph file could not be read. The numbers below still came from Klipper.
                    {{ fileHint }}
                </div>

                <table v-if="fits[axis] && fits[axis].length" class="cxm-shp-table">
                    <thead>
                        <tr>
                            <th>Shaper</th>
                            <th>Frequency</th>
                            <th>Vibrations left</th>
                            <th>Smoothing</th>
                            <th>Max acceleration</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr
                            v-for="fit in fits[axis]"
                            :key="fit.name"
                            :class="{ 'cxm-shp-best': recommended[axis] && recommended[axis].type === fit.name }">
                            <td>{{ fit.name }}</td>
                            <td>{{ fit.freq.toFixed(1) }} Hz</td>
                            <td>{{ fit.vib.toFixed(1) }} %</td>
                            <td>{{ fit.smooth.toFixed(3) }}</td>
                            <td>{{ fit.maxAccel ? fit.maxAccel + ' mm/s²' : '-' }}</td>
                        </tr>
                    </tbody>
                </table>
            </div>

            <div class="cxm-shp-save">
                <div class="cxm-shp-small">
                    Save writes these to printer.cfg and restarts Klipper. Until then they only last until the next restart.
                </div>
                <button type="button" class="cxm-btn cxm-btn-main" :disabled="printing || klipperBusy" @click="saveDialog = true">
                    Save to printer.cfg
                </button>
            </div>
        </template>

        <!-- start confirmation -->
        <v-dialog v-model="runDialog" max-width="520">
            <v-card class="cxm-shp-dialog">
                <v-card-title>Measure input shaping?</v-card-title>
                <v-card-text>
                    <p>The toolhead will home if needed, move to the test point and shake hard along X and then Y.</p>
                    <ul class="cxm-shp-list">
                        <li>The bed is clear and nothing sits near {{ testPoint }}.</li>
                        <li>
                            {{ cxmCarriageText }} is on the carriage. Hotends differ in weight, so the result is for
                            that one.
                        </li>
                        <li>You are standing by the printer. It can be very loud.</li>
                    </ul>
                </v-card-text>
                <v-card-actions>
                    <v-spacer />
                    <button type="button" class="cxm-btn mr-2" @click="runDialog = false">Cancel</button>
                    <button type="button" class="cxm-btn cxm-btn-main" @click="start">Start</button>
                </v-card-actions>
            </v-card>
        </v-dialog>

        <!-- save confirmation -->
        <v-dialog v-model="saveDialog" max-width="480">
            <v-card class="cxm-shp-dialog">
                <v-card-title>Save to printer.cfg?</v-card-title>
                <v-card-text>
                    <p>
                        This replaces the shaper type and frequency for X and Y in printer.cfg and restarts Klipper.
                        Do not do this during a print.
                    </p>
                </v-card-text>
                <v-card-actions>
                    <v-spacer />
                    <button type="button" class="cxm-btn mr-2" @click="saveDialog = false">Cancel</button>
                    <button type="button" class="cxm-btn cxm-btn-main" @click="save">Save and restart</button>
                </v-card-actions>
            </v-card>
        </v-dialog>
    </div>
</template>

<script lang="ts">
// One-click input shaping for the CXM Wizards page.
//
// Measure = (G28 if needed) + SHAPER_CALIBRATE NAME=cxm. Klipper then
//   * shakes X and Y and applies the best shaper to each axis straight away,
//   * stages it for SAVE_CONFIG,
//   * writes /tmp/calibration_data_x_cxm.csv and ..._y_cxm.csv (the resonance curve plus each shaper's curve),
//   * prints the fitted shapers, their vibration/smoothing/max accel and the recommended one to the console.
// This page reads those two files back through Moonraker and parses the console lines, then draws them.
// The files are reached through a symlink in the config folder:  ln -s /tmp ~/printer_data/config/klipper_tmp
import Component from 'vue-class-component'
import { Mixins, Watch } from 'vue-property-decorator'
import axios from 'axios'
import CxmMixin from '@/components/mixins/cxm'

interface ShaperLine {
    name: string
    freq: number
    vals: number[]
}

interface AxisData {
    freq: number[]
    psd: number[]
    shapers: ShaperLine[]
}

interface Fit {
    name: string
    freq: number
    vib: number
    smooth: number
    maxAccel: number
}

interface Recommended {
    type: string
    freq: number
}

const NAME = 'cxm'
const FOLDER = 'klipper_tmp'
const COLORS: Record<string, string> = {
    zv: '#7fc8ff',
    mzv: '#b48cff',
    zvd: '#ff7ab6',
    ei: '#ffe066',
    '2hump_ei': '#5fe0c8',
    '3hump_ei': '#9bd16a',
}

// drawing area of the graph (viewBox units)
const W = 900
const H = 280
const PL = 12
const PR = 16
const PT = 16
const PB = 30

@Component
export default class CxmShaping extends Mixins(CxmMixin) {
    readonly W = W
    readonly H = H
    readonly PT = PT
    readonly PB = PB
    readonly PR = PR
    readonly axes = ['x', 'y']

    runDialog = false
    saveDialog = false
    running = false
    error = ''
    startedAt = 0
    lastLine = ''
    progressAxis = ''
    measuredWith = ''
    data: Record<string, AxisData | null> = { x: null, y: null }
    fits: Record<string, Fit[]> = { x: [], y: [] }
    recommended: Record<string, Recommended | null> = { x: null, y: null }
    fileError = ''
    timer: ReturnType<typeof setTimeout> | null = null

    get printing(): boolean {
        return ['printing', 'paused'].includes(this.$store.state.printer.print_stats?.state)
    }

    get klipperBusy(): boolean {
        return this.$store.state.printer.idle_timeout?.state === 'Printing'
    }

    get homedAll(): boolean {
        return (this.$store.state.printer.toolhead?.homed_axes ?? '').includes('xyz')
    }

    get testPoint(): string {
        const points = this.$store.state.printer.configfile?.settings?.resonance_tester?.probe_points
        const first = String(Array.isArray(points) ? points[0] : (points ?? ''))
        const n = first.match(/-?[\d.]+/g)

        return n && n.length >= 3 ? 'X' + n[0] + ' Y' + n[1] + ' Z' + n[2] : 'the test point in your config'
    }

    get hasResults(): boolean {
        return this.axes.some((axis) => this.data[axis] || this.recommended[axis])
    }

    get blocked(): string {
        if (this.printing) return 'A print is running. Input shaping can only be measured when the printer is idle.'
        if (this.cxmInstalled && this.cxmTool === -2)
            return 'CXM does not know what is on the carriage. Check it, then run CXM_SET_TOOL TOOL=n (or -1 if empty).'

        return ''
    }

    get canRun(): boolean {
        return !this.running && !this.blocked && !this.klipperBusy
    }

    get progressTitle(): string {
        if (this.progressAxis) return 'Calculating the best shaper for ' + this.progressAxis.toUpperCase() + '…'

        return 'Shaking the toolhead, X then Y…'
    }

    get fileHint(): string {
        return this.fileError
            ? this.fileError +
                  ' Create the link once with: ln -s /tmp ~/printer_data/config/' +
                  FOLDER +
                  ' (on the printer computer).'
            : ''
    }

    activeShaper(axis: string): string {
        const shaper = this.$store.state.printer.input_shaper
        if (!shaper) return 'none'
        const type = shaper['shaper_type_' + axis]
        const freq = parseFloat(shaper['shaper_freq_' + axis] ?? 0)
        if (!type) return 'none'

        return freq > 0 ? type + ' ' + freq.toFixed(1) + ' Hz' : type
    }

    askRun() {
        if (!this.canRun) return
        this.runDialog = true
    }

    start() {
        this.runDialog = false
        if (!this.canRun) return

        this.error = ''
        this.fileError = ''
        this.lastLine = ''
        this.progressAxis = ''
        this.measuredWith = this.cxmCarriageText
        this.data = { x: null, y: null }
        this.fits = { x: [], y: [] }
        this.recommended = { x: null, y: null }
        this.startedAt = Date.now()
        this.running = true
        if (this.timer) clearTimeout(this.timer)
        this.timer = setTimeout(() => this.finish('The measurement took too long. See the console.'), 15 * 60 * 1000)

        const script = (this.homedAll ? '' : 'G28\n') + 'SHAPER_CALIBRATE NAME=' + NAME
        this.$store.dispatch('printer/sendGcode', script)
    }

    save() {
        this.saveDialog = false
        if (this.printing) return

        this.$store.dispatch('printer/sendGcode', 'SAVE_CONFIG')
    }

    // the console lines since the run started
    get newEvents(): { type: string; message: string }[] {
        const events: { date: Date; type: string; message: string }[] = this.$store.state.server.events ?? []

        return events.filter((event) => new Date(event.date).getTime() >= this.startedAt)
    }

    @Watch('newEvents')
    eventsChanged() {
        if (!this.running) return

        const state = this.scan()
        if (state === 'failed') this.finish(this.scanError)
        else if (state === 'done') this.finish('')
    }

    scanError = ''
    files: Record<string, string> = {}

    // read the console lines since startedAt: fills fits / recommended / progress and says how far the run is
    scan(): string {
        let axis = ''
        let done = false
        let failed = ''
        const fits: Record<string, Fit[]> = { x: [], y: [] }
        const recommended: Record<string, Recommended | null> = { x: null, y: null }
        const pendingAccel: Record<string, number> = {}
        const files: Record<string, string> = {}

        for (const event of this.newEvents) {
            const text = String(event.message ?? '')
            if (event.type === 'command') continue

            const calc = /parameters for (\w) axis/i.exec(text)
            if (calc) {
                axis = calc[1].toLowerCase()
                this.progressAxis = axis
            }

            const fit = /Fitted shaper '(\w+)' frequency = ([\d.]+) Hz \(vibrations = ([\d.]+)%, smoothing ~= ([\d.]+)\)/.exec(
                text
            )
            if (fit && axis) {
                fits[axis].push({
                    name: fit[1],
                    freq: parseFloat(fit[2]),
                    vib: parseFloat(fit[3]),
                    smooth: parseFloat(fit[4]),
                    maxAccel: 0,
                })
            }

            const accel = /with '(\w+)', suggested max_accel <= (\d+) mm\/sec\^2/.exec(text)
            if (accel && axis) pendingAccel[axis + ':' + accel[1]] = parseInt(accel[2])

            const rec = /Recommended shaper_type_(\w) = (\w+), shaper_freq_\w = ([\d.]+) Hz/.exec(text)
            if (rec) recommended[rec[1].toLowerCase()] = { type: rec[2], freq: parseFloat(rec[3]) }

            const written = /calibration data written to \/tmp\/(calibration_data_(\w)_\S+\.csv) file/.exec(text)
            if (written) files[written[2].toLowerCase()] = written[1]

            if (/SAVE_CONFIG command will update/.test(text)) done = true
            if (event.type === 'error' || text.startsWith('!! ')) failed = text.replace(/^!! /, '')
            if (event.type !== 'command') this.lastLine = text.split('\n')[0].slice(0, 140)
        }

        for (const a of this.axes) {
            for (const f of fits[a]) f.maxAccel = pendingAccel[a + ':' + f.name] ?? 0
        }
        this.fits = fits
        this.recommended = recommended
        this.files = files

        this.scanError = failed
        if (failed) return 'failed'

        return done ? 'done' : 'running'
    }

    // the toolhead is idle while Klipper calculates, so idle does not mean finished. Stop waiting if Klipper
    // shuts down or restarts, or after 15 minutes.
    @Watch('klipperState')
    klipperStateChanged(state: string) {
        if (this.running && state !== 'ready') this.finish('Klipper stopped or restarted during the measurement.')
    }

    get klipperState(): string {
        return this.$store.state.printer.webhooks?.state ?? 'ready'
    }

    // coming back to the page (or reloading it): pick up the last run from the console history and the files
    mounted() {
        const events: { date: Date; type: string; message: string }[] = this.$store.state.server.events ?? []
        let last = -1
        events.forEach((event, i) => {
            if (event.type === 'command' && /SHAPER_CALIBRATE/i.test(String(event.message))) last = i
        })
        if (last < 0) {
            this.loadFiles()

            return
        }

        this.startedAt = new Date(events[last].date).getTime()
        this.measuredWith = this.cxmCarriageText
        const state = this.scan()
        if (state === 'running' && this.klipperBusy) {
            this.running = true
            this.timer = setTimeout(() => this.finish('The measurement took too long. See the console.'), 15 * 60 * 1000)
        } else if (state === 'failed') {
            this.error = this.scanError
        } else {
            this.loadFiles()
        }
    }

    beforeDestroy() {
        if (this.timer) clearTimeout(this.timer)
    }

    hasAnyRecommendation(): boolean {
        return this.axes.some((axis) => this.recommended[axis])
    }

    async finish(failed: string) {
        if (!this.running) return
        this.running = false
        if (this.timer) clearTimeout(this.timer)
        if (failed) {
            this.error = failed

            return
        }

        await this.loadFiles()
    }

    async loadFiles() {
        const base = this.$store.getters['socket/getUrl'] + '/server/files/config/' + FOLDER + '/'
        for (const axis of this.axes) {
            try {
                const res = await axios.get(base + (this.files[axis] ?? 'calibration_data_' + axis + '_' + NAME + '.csv'), {
                    params: { t: Date.now() },
                    responseType: 'text',
                    transformResponse: (r) => r,
                })
                this.$set(this.data, axis, this.parse(String(res.data)))
            } catch (e) {
                this.$set(this.data, axis, null)
                this.fileError = 'The graph data was not found at config/' + FOLDER + '.'
            }
        }
    }

    // calibration_data_*.csv:  freq,psd_x,psd_y,psd_z,psd_xyz,shapers:,zv(59.0),mzv(...)...  (shaper columns are multipliers)
    parse(text: string): AxisData | null {
        const lines = text.trim().split(/\r?\n/)
        if (lines.length < 3) return null

        const head = lines[0].split(',')
        const xyz = head.indexOf('psd_xyz')
        const mark = head.indexOf('shapers:')
        if (xyz < 0) return null

        const shapers: ShaperLine[] = []
        if (mark >= 0) {
            for (let i = mark + 1; i < head.length; i++) {
                const m = /^(.+)\(([\d.]+)\)$/.exec(head[i].trim())
                if (m) shapers.push({ name: m[1], freq: parseFloat(m[2]), vals: [] })
            }
        }

        const freq: number[] = []
        const psd: number[] = []
        for (let r = 1; r < lines.length; r++) {
            const cols = lines[r].split(',')
            const f = parseFloat(cols[0])
            const p = parseFloat(cols[xyz])
            if (isNaN(f) || isNaN(p)) continue
            freq.push(f)
            psd.push(p)
            shapers.forEach((s, k) => s.vals.push(parseFloat(cols[mark + 1 + k]) || 0))
        }
        if (freq.length < 3) return null

        return { freq, psd, shapers }
    }

    // everything the SVG needs for one axis
    chart(axis: string) {
        const d = this.data[axis]
        const empty = { area: '', psd: '', after: '', shapers: [] as any[], ticks: [] as any[], mark: null as number | null }
        if (!d) return empty

        const fmax = d.freq[d.freq.length - 1]
        const fmin = 0
        let vmax = Math.max(...d.psd)
        if (!isFinite(vmax) || vmax <= 0) vmax = 1

        const x = (f: number) => PL + ((f - fmin) / (fmax - fmin)) * (W - PL - PR)
        const y = (v: number) => H - PB - (Math.min(v, vmax) / vmax) * (H - PT - PB)
        const line = (vals: number[]) =>
            vals.map((v, i) => (i === 0 ? 'M' : 'L') + x(d.freq[i]).toFixed(1) + ' ' + y(v).toFixed(1)).join(' ')

        const psdPath = line(d.psd)
        const area = psdPath + ' L' + x(fmax).toFixed(1) + ' ' + (H - PB) + ' L' + x(fmin).toFixed(1) + ' ' + (H - PB) + ' Z'
        const best = this.recommended[axis]
        // like Klipper's own graph: each shaper's reduction ratio (0..1) on a second axis on the right,
        // and the resonance curve after the recommended shaper on the main axis
        const y2 = (v: number) => H - PB - Math.min(Math.max(v, 0), 1) * (H - PT - PB)
        const ratio = (vals: number[]) =>
            vals.map((v, i) => (i === 0 ? 'M' : 'L') + x(d.freq[i]).toFixed(1) + ' ' + y2(v).toFixed(1)).join(' ')
        const lines = d.shapers.map((s) => ({
            name: s.name,
            color: COLORS[s.name] ?? '#cccccc',
            best: !!best && best.type === s.name,
            path: ratio(s.vals),
        }))
        const chosen = d.shapers.find((s) => !!best && s.name === best.type)
        const after = chosen ? line(chosen.vals.map((v, i) => v * d.psd[i])) : ''

        const ticks = []
        for (let f = 0; f <= fmax; f += 20) ticks.push({ f, x: x(f) })

        return { area, psd: psdPath, after, shapers: lines, ticks, mark: best ? x(best.freq) : null }
    }
}
</script>

<style scoped>
.cxm-shp {
    display: flex;
    flex-direction: column;
    gap: 14px;
}

.cxm-shp-top {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 14px;
    padding: 14px 16px;
    border-radius: 12px;
    background: rgba(255, 255, 255, 0.03);
    border: 1px solid rgba(255, 138, 31, 0.25);
}

.cxm-shp-facts {
    display: flex;
    flex-wrap: wrap;
    gap: 22px;
}

.cxm-shp-fact {
    display: flex;
    flex-direction: column;
}

.cxm-shp-lbl {
    font-size: 11px;
    letter-spacing: 1.5px;
    text-transform: uppercase;
    color: #8a94a8;
}

.cxm-shp-val {
    font-size: 18px;
    font-weight: 700;
}

.cxm-shp-warn,
.cxm-shp-error {
    padding: 10px 14px;
    border-radius: 10px;
    font-size: 13px;
}

.cxm-shp-warn {
    color: #ffb020;
    background: rgba(255, 176, 32, 0.08);
}

.cxm-shp-error {
    color: #ff4d5e;
    background: rgba(255, 77, 94, 0.1);
}

.cxm-shp-run {
    padding: 16px;
    border-radius: 12px;
    border: 1px solid rgba(61, 220, 132, 0.4);
    background: rgba(61, 220, 132, 0.06);
}

.cxm-shp-run-title {
    font-size: 18px;
    font-weight: 700;
}

.cxm-shp-run-sub,
.cxm-shp-small {
    font-size: 12px;
    color: #8a94a8;
}

.cxm-shp-run-line {
    margin-top: 8px;
    font-family: monospace;
    font-size: 12px;
    color: #c9d1e0;
}

.cxm-shp-result-head {
    font-size: 16px;
    font-weight: 700;
}

.cxm-shp-card {
    padding: 14px 16px;
    border-radius: 12px;
    background: rgba(255, 255, 255, 0.03);
    border: 1px solid rgba(255, 255, 255, 0.08);
}

.cxm-shp-card-head {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    justify-content: space-between;
    gap: 10px;
    margin-bottom: 10px;
}

.cxm-shp-axis {
    font-size: 20px;
    font-weight: 800;
    letter-spacing: 1px;
}

.cxm-shp-rec {
    display: flex;
    flex-direction: column;
    align-items: flex-end;
}

.cxm-shp-rec-lbl {
    font-size: 11px;
    letter-spacing: 1.5px;
    text-transform: uppercase;
    color: #3ddc84;
}

.cxm-shp-rec-val {
    font-size: 20px;
    font-weight: 800;
    color: #3ddc84;
}

.cxm-shp-chart {
    width: 100%;
    height: auto;
    display: block;
}

.cxm-shp-legend {
    display: flex;
    flex-wrap: wrap;
    gap: 6px 16px;
    margin: 8px 0 10px;
    font-size: 12px;
    color: #c9d1e0;
}

.cxm-shp-key i {
    display: inline-block;
    width: 14px;
    height: 4px;
    margin-right: 6px;
    border-radius: 2px;
    vertical-align: middle;
}

.cxm-shp-table {
    width: 100%;
    border-collapse: collapse;
    font-size: 13px;
}

.cxm-shp-table th {
    text-align: left;
    font-size: 11px;
    letter-spacing: 1px;
    text-transform: uppercase;
    color: #8a94a8;
    padding: 4px 8px;
}

.cxm-shp-table td {
    padding: 5px 8px;
    border-top: 1px solid rgba(255, 255, 255, 0.06);
}

.cxm-shp-best td {
    color: #3ddc84;
    font-weight: 700;
    background: rgba(61, 220, 132, 0.07);
}

.cxm-shp-save {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
}

.cxm-shp-list {
    padding-left: 18px;
    font-size: 14px;
}

.cxm-shp-dialog {
    background: #151b29;
}

.cxm-btn {
    height: 32px;
    padding: 0 14px;
    border-radius: 8px;
    border: 1px solid rgba(255, 138, 31, 0.5);
    color: #ffb35c;
    font-size: 13px;
    font-weight: 700;
    letter-spacing: 0.5px;
}

.cxm-btn-main {
    background: #ff8a1f;
    border-color: #ff8a1f;
    color: #1a0e00;
}

.cxm-btn:disabled {
    opacity: 0.45;
    cursor: not-allowed;
}
</style>
