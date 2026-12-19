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

                <template v-if="data[axis] && charts[axis]">
                    <svg
                        :viewBox="'0 0 ' + W + ' ' + H"
                        class="cxm-shp-chart"
                        preserveAspectRatio="xMidYMid meet"
                        role="img"
                        :aria-label="axis.toUpperCase() + ' axis frequency response and shapers'">
                        <rect x="0" y="0" :width="W" :height="H" fill="#0f1420" rx="8" />
                        <text :x="W / 2" y="26" text-anchor="middle" fill="#e6ebf5" font-size="17" font-weight="700">
                            Frequency response and shapers
                        </text>

                        <!-- grid and axis numbers -->
                        <g v-for="t in charts[axis].xTicks" :key="'x' + t.label">
                            <line :x1="t.x" :y1="PT" :x2="t.x" :y2="H - PB" stroke="#2a3550" stroke-width="1" />
                            <text :x="t.x" :y="H - PB + 18" text-anchor="middle" fill="#9aa5ba" font-size="12">
                                {{ t.label }}
                            </text>
                        </g>
                        <g v-for="t in charts[axis].yTicks" :key="'y' + t.label">
                            <line :x1="PL" :y1="t.y" :x2="W - PR" :y2="t.y" stroke="#2a3550" stroke-width="1" />
                            <text :x="PL - 8" :y="t.y + 4" text-anchor="end" fill="#9aa5ba" font-size="12">
                                {{ t.label }}
                            </text>
                        </g>
                        <g v-for="t in charts[axis].rTicks" :key="'r' + t.label">
                            <text :x="W - PR + 8" :y="t.y + 4" text-anchor="start" fill="#9aa5ba" font-size="12">
                                {{ t.label }}
                            </text>
                        </g>
                        <text :x="PL" :y="PT - 6" fill="#9aa5ba" font-size="12">{{ charts[axis].expLabel }}</text>
                        <text :x="(PL + W - PR) / 2" :y="H - 10" text-anchor="middle" fill="#c9d1e0" font-size="13">
                            Frequency, Hz
                        </text>
                        <text
                            :transform="'translate(16 ' + (PT + H - PB) / 2 + ') rotate(-90)'"
                            text-anchor="middle"
                            fill="#c9d1e0"
                            font-size="13">
                            Power spectral density
                        </text>
                        <text
                            :transform="'translate(' + (W - 14) + ' ' + (PT + H - PB) / 2 + ') rotate(-90)'"
                            text-anchor="middle"
                            fill="#c9d1e0"
                            font-size="13">
                            Shaper vibration reduction (ratio)
                        </text>

                        <!-- shaper reduction, dotted, on the right-hand axis -->
                        <path
                            v-for="s in charts[axis].shapers"
                            :key="'s' + s.name"
                            :d="s.path"
                            fill="none"
                            :stroke="s.color"
                            :stroke-width="s.best ? 2.4 : 1.6"
                            :stroke-dasharray="s.best ? '9 3 2 3' : '2 3'"
                            :opacity="s.best ? 1 : 0.85" />

                        <!-- vibration of the axis, on the left-hand axis -->
                        <path
                            v-for="c in charts[axis].series"
                            :key="'c' + c.name"
                            :d="c.path"
                            fill="none"
                            :stroke="c.color"
                            :stroke-width="c.width" />
                        <path
                            v-if="charts[axis].after"
                            :d="charts[axis].after"
                            fill="none"
                            stroke="#22e0ff"
                            stroke-width="2.4" />

                        <!-- left legend: the curves -->
                        <g :transform="'translate(' + (PL + 10) + ' ' + (PT + 8) + ')'">
                            <rect
                                x="0"
                                y="0"
                                width="118"
                                :height="charts[axis].legendLeft.length * 20 + 8"
                                rx="5"
                                fill="rgba(15,20,32,0.85)"
                                stroke="#2a3550" />
                            <g v-for="(l, i) in charts[axis].legendLeft" :key="l.name">
                                <line
                                    x1="8"
                                    :y1="i * 20 + 17"
                                    x2="30"
                                    :y2="i * 20 + 17"
                                    :stroke="l.color"
                                    stroke-width="3" />
                                <text x="38" :y="i * 20 + 21" fill="#e6ebf5" font-size="12">{{ l.name }}</text>
                            </g>
                        </g>

                        <!-- right legend: the shapers -->
                        <g :transform="'translate(' + (W - PR - 392) + ' ' + (PT + 8) + ')'">
                            <rect
                                x="0"
                                y="0"
                                width="384"
                                :height="charts[axis].legendRight.length * 18 + 10"
                                rx="5"
                                fill="rgba(15,20,32,0.85)"
                                stroke="#2a3550" />
                            <g v-for="(l, i) in charts[axis].legendRight" :key="'lr' + i">
                                <line
                                    v-if="l.color"
                                    x1="8"
                                    :y1="i * 18 + 16"
                                    x2="30"
                                    :y2="i * 18 + 16"
                                    :stroke="l.color"
                                    stroke-width="2.4"
                                    :stroke-dasharray="l.best ? '9 3 2 3' : '2 3'" />
                                <text
                                    :x="l.color ? 38 : 10"
                                    :y="i * 18 + 20"
                                    fill="#e6ebf5"
                                    font-size="11"
                                    :font-weight="l.color ? 400 : 700">
                                    {{ l.text }}
                                </text>
                            </g>
                        </g>
                    </svg>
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
                    Save writes these to printer.cfg and restarts Klipper. Until then they only last until the next
                    restart.
                </div>
                <button
                    type="button"
                    class="cxm-btn cxm-btn-main"
                    :disabled="printing || klipperBusy"
                    @click="saveDialog = true">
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
                        This replaces the shaper type and frequency for X and Y in printer.cfg and restarts Klipper. Do
                        not do this during a print.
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
import { shaperResponse } from '@/components/cxm/shapers'

interface ShaperHead {
    name: string
    freq: number
}

interface AxisData {
    freq: number[]
    x: number[]
    y: number[]
    z: number[]
    xyz: number[]
    shapers: ShaperHead[]
}

interface ChartModel {
    expLabel: string
    xTicks: { x: number; label: string }[]
    yTicks: { y: number; label: string }[]
    rTicks: { y: number; label: string }[]
    series: { name: string; color: string; width: number; path: string }[]
    shapers: { name: string; color: string; best: boolean; path: string }[]
    after: string
    legendLeft: { name: string; color: string }[]
    legendRight: { text: string; color: string; best: boolean }[]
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
    zv: '#4aa3ff',
    mzv: '#ffa94d',
    zvd: '#ff7ab6',
    ei: '#a3d95b',
    '2hump_ei': '#ff6b6b',
    '3hump_ei': '#c39bff',
}

// drawing area of the graph (viewBox units)
const W = 900
const H = 640
const PL = 64
const PR = 70
const PT = 44
const PB = 56
const FMAX = 200

@Component
export default class CxmShaping extends Mixins(CxmMixin) {
    readonly W = W
    readonly PL = PL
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

            const fit =
                /Fitted shaper '(\w+)' frequency = ([\d.]+) Hz \(vibrations = ([\d.]+)%, smoothing ~= ([\d.]+)\)/.exec(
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

        // an error that shows up after the run finished (for example CXM's start-up message after a restart) is not a failure
        const finished = done || this.axes.some((a) => recommended[a])
        this.scanError = finished ? '' : failed
        if (this.scanError) return 'failed'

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
            this.timer = setTimeout(
                () => this.finish('The measurement took too long. See the console.'),
                15 * 60 * 1000
            )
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
                const res = await axios.get(
                    base + (this.files[axis] ?? 'calibration_data_' + axis + '_' + NAME + '.csv'),
                    {
                        params: { t: Date.now() },
                        responseType: 'text',
                        transformResponse: (r) => r,
                    }
                )
                this.$set(this.data, axis, this.parse(String(res.data)))
            } catch {
                this.$set(this.data, axis, null)
                this.fileError = 'The graph data was not found at config/' + FOLDER + '.'
            }
        }
    }

    // calibration_data_*.csv:  freq,psd_x,psd_y,psd_z,psd_xyz,shapers:,zv(59.0),mzv(...)...
    // Only the header names and frequencies of the shaper columns are used: Klipper writes the shaper columns on a
    // different frequency grid from the rows, so the curves are worked out in shapers.ts instead.
    parse(text: string): AxisData | null {
        const lines = text.trim().split(/\r?\n/)
        if (lines.length < 3) return null

        const head = lines[0].split(',')
        const col = (name: string) => head.indexOf(name)
        const ix = col('psd_x')
        const iy = col('psd_y')
        const iz = col('psd_z')
        const ixyz = col('psd_xyz')
        const mark = col('shapers:')
        if (ixyz < 0) return null

        const shapers: ShaperHead[] = []
        if (mark >= 0) {
            for (let i = mark + 1; i < head.length; i++) {
                const m = /^(.+)\(([\d.]+)\)$/.exec(head[i].trim())
                if (m) shapers.push({ name: m[1], freq: parseFloat(m[2]) })
            }
        }

        const out: AxisData = { freq: [], x: [], y: [], z: [], xyz: [], shapers }
        for (let r = 1; r < lines.length; r++) {
            const cols = lines[r].split(',')
            const f = parseFloat(cols[0])
            const total = parseFloat(cols[ixyz])
            if (isNaN(f) || isNaN(total) || f > FMAX) continue
            out.freq.push(f)
            out.x.push(parseFloat(cols[ix]) || 0)
            out.y.push(parseFloat(cols[iy]) || 0)
            out.z.push(parseFloat(cols[iz]) || 0)
            out.xyz.push(total)
        }
        if (out.freq.length < 3) return null

        return out
    }

    // everything the SVG needs, worked out once per change
    get charts(): Record<string, ChartModel | null> {
        const result: Record<string, ChartModel | null> = {}
        for (const axis of this.axes) result[axis] = this.buildChart(axis)

        return result
    }

    buildChart(axis: string): ChartModel | null {
        const d = this.data[axis]
        if (!d) return null

        const best = this.recommended[axis]
        const x = (f: number) => PL + (f / FMAX) * (W - PL - PR)

        // left axis: scientific notation like Klipper's own graph, steps of 0.5 or 1 unit
        const vmax = Math.max(...d.xyz, 1e-30)
        const exp = Math.floor(Math.log10(vmax))
        const unit = Math.pow(10, exp)
        const step = Math.ceil(vmax / unit) > 4 ? 1 : 0.5
        const top = Math.ceil(vmax / unit / step) * step * unit
        const yL = (v: number) => H - PB - (Math.min(v, top) / top) * (H - PT - PB)
        const yR = (r: number) => H - PB - Math.min(Math.max(r, 0), 1) * (H - PT - PB)

        const trace = (freqs: number[], vals: number[], y: (v: number) => number) =>
            vals.map((v, i) => (i === 0 ? 'M' : 'L') + x(freqs[i]).toFixed(1) + ' ' + y(v).toFixed(1)).join(' ')

        const xTicks = []
        for (let f = 0; f <= FMAX; f += 25) xTicks.push({ x: x(f), label: String(f) })
        const yTicks = []
        for (let v = 0; v <= top / unit + 1e-9; v += step) yTicks.push({ y: yL(v * unit), label: v.toFixed(1) })
        const rTicks = []
        for (let r = 0; r <= 1.0001; r += 0.2) rTicks.push({ y: yR(r), label: r.toFixed(1) })

        const series = [
            { name: 'X+Y+Z', color: '#b266ff', width: 2.2, path: trace(d.freq, d.xyz, yL) },
            { name: 'X', color: '#ff5a5a', width: 1.6, path: trace(d.freq, d.x, yL) },
            { name: 'Y', color: '#4cd964', width: 1.6, path: trace(d.freq, d.y, yL) },
            { name: 'Z', color: '#4da3ff', width: 1.6, path: trace(d.freq, d.z, yL) },
        ]

        // shaper curves on a 0.5 Hz grid; the recommended one also gives the 'after shaper' line
        const grid: number[] = []
        for (let f = 0; f <= FMAX; f += 0.5) grid.push(f)
        const shapers = d.shapers.map((s) => ({
            name: s.name,
            color: COLORS[s.name] ?? '#cccccc',
            best: !!best && best.type === s.name,
            path: trace(grid, shaperResponse(s.name, s.freq, grid), yR),
        }))

        let after = ''
        const chosen = d.shapers.find((s) => !!best && s.name === best.type)
        if (chosen) {
            const ratio = shaperResponse(chosen.name, chosen.freq, d.freq)
            after = trace(
                d.freq,
                d.xyz.map((v, i) => v * ratio[i]),
                yL
            )
        }

        const fits = this.fits[axis] ?? []
        const legendRight = d.shapers.map((s) => {
            const fit = fits.find((f) => f.name === s.name)
            const extra = fit
                ? ', vibr=' +
                  fit.vib.toFixed(1) +
                  '%, sm~=' +
                  fit.smooth.toFixed(3) +
                  (fit.maxAccel ? ', accel<=' + fit.maxAccel : '')
                : ''

            return {
                text: s.name.toUpperCase() + ' (' + s.freq.toFixed(1) + ' Hz' + extra + ')',
                color: COLORS[s.name] ?? '#cccccc',
                best: !!best && best.type === s.name,
            }
        })
        if (best) legendRight.push({ text: 'Recommended shaper: ' + best.type.toUpperCase(), color: '', best: false })

        const legendLeft = series.map((s) => ({ name: s.name, color: s.color }))
        if (after) legendLeft.push({ name: 'After shaper', color: '#22e0ff' })

        return {
            expLabel: '1e' + exp,
            xTicks,
            yTicks,
            rTicks,
            series,
            shapers,
            after,
            legendLeft,
            legendRight,
        }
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
