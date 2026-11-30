<template>
    <div v-if="available" class="cxm-sense">
        <span
            :class="['cxm-sense-live', { 'cxm-sense-live-on': pressed }]"
            :title="'Carriage switch reads: ' + (pressed ? 'a hotend is on the carriage' : 'empty')">
            <span class="cxm-sense-led" />
            Switch · {{ pressed ? 'hotend on' : 'empty' }}
        </span>
        <button
            type="button"
            :class="['cxm-sense-btn', changesOn ? 'cxm-sense-on' : 'cxm-sense-off']"
            :disabled="busy"
            :title="
                changesOn
                    ? 'Pick-up / drop-off check ON: a missed pick-up or drop-off stops before anything moves. Click to turn off.'
                    : 'Pick-up / drop-off check OFF: tool changes are not checked, watch them. Click to turn on.'
            "
            @click="toggle('CHANGES', !changesOn)">
            <span class="cxm-sense-led" />
            Pick-up check
            <span class="cxm-sense-state">{{ changesOn ? 'ON' : 'OFF' }}</span>
        </button>
        <button
            type="button"
            :class="['cxm-sense-btn', runoutOn ? 'cxm-sense-on' : 'cxm-sense-off']"
            :title="
                runoutOn
                    ? 'Runout ON: the print pauses if the switch releases mid-print. Click to turn off.'
                    : 'Runout OFF: running out of filament will not pause the print. Click to turn on.'
            "
            @click="toggle('RUNOUT', !runoutOn)">
            <span class="cxm-sense-led" />
            Runout
            <span class="cxm-sense-state">{{ runoutOn ? 'ON' : 'OFF' }}</span>
        </button>
    </div>
</template>

<script lang="ts">
// CXM carriage switch on/off, for the Cockpit tab bar: two saved settings
// (CXM_SENSOR CHANGES= / RUNOUT=, CXM.cfg v1.23+). The live state comes from _CXM_STATE
// (sensor_off / runout_off), which CXM sets at start from CXM_variables.cfg, so the
// buttons always show what Klipper is really doing. A check that is off shows red.
import Component from 'vue-class-component'
import { Mixins } from 'vue-property-decorator'
import CxmMixin from '@/components/mixins/cxm'
import { PrinterStateMacro } from '@/store/printer/types'

@Component
export default class CxmSensorToggles extends Mixins(CxmMixin) {
    get macros(): PrinterStateMacro[] {
        return this.$store.getters['printer/getMacros'] ?? []
    }

    // only once CXM.cfg has the CXM_SENSOR command
    get available(): boolean {
        return this.cxmInstalled && this.macros.some((m) => m.name.toUpperCase() === 'CXM_SENSOR')
    }

    get pressed(): boolean {
        return this.cxmSensor === 'PRESSED'
    }

    get changesOn(): boolean {
        const live = this.cxmState.sensor_off
        if (live !== undefined) return parseInt(live) === 0

        return parseInt(this.cxmVars.cxm_sense_changes ?? 1) === 1
    }

    get runoutOn(): boolean {
        const live = this.cxmState.runout_off
        if (live !== undefined) return parseInt(live) === 0

        return parseInt(this.cxmVars.cxm_sense_runout ?? 1) === 1
    }

    // CXM refuses to change the pick-up check in the middle of a tool change or dock test
    get busy(): boolean {
        return parseInt(this.cxmState.busy ?? 0) === 1 || parseInt(this.cxmState.test_running ?? 0) === 1
    }

    toggle(name: 'CHANGES' | 'RUNOUT', on: boolean) {
        if (name === 'CHANGES' && this.busy) return

        this.$store.dispatch('printer/sendGcode', `CXM_SENSOR ${name}=${on ? 1 : 0}`)
    }
}
</script>

<style scoped>
.cxm-sense {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    justify-content: flex-end;
    gap: 10px;
    padding: 6px 0;
}

.cxm-sense-live,
.cxm-sense-btn {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    height: 32px;
    padding: 0 12px;
    border-radius: 16px;
    font-family: 'Rajdhani', 'Avenir Next Condensed', 'Barlow Condensed', 'Arial Narrow', sans-serif;
    font-size: 15px;
    font-weight: 700;
    letter-spacing: 1.5px;
    text-transform: uppercase;
    white-space: nowrap;
}

.cxm-sense-live {
    color: #8a94a8;
    padding: 0 4px;
}

.cxm-sense-live-on {
    color: #ffb35c;
}

.cxm-sense-btn {
    border: 1px solid #2f3a52;
    background: #161d2a;
    color: #c9d1e0;
    transition:
        border-color 0.15s,
        background 0.15s;
}

.cxm-sense-btn:hover:not(:disabled) {
    border-color: rgba(255, 138, 31, 0.7);
}

.cxm-sense-btn:disabled {
    opacity: 0.45;
    cursor: not-allowed;
}

.cxm-sense-led {
    width: 9px;
    height: 9px;
    border-radius: 50%;
    background: #3a4458;
    flex-shrink: 0;
}

.cxm-sense-live-on .cxm-sense-led {
    background: #ff8a1f;
    box-shadow: 0 0 8px rgba(255, 138, 31, 0.9);
}

.cxm-sense-state {
    min-width: 30px;
    padding: 1px 6px;
    border-radius: 8px;
    font-size: 12px;
    text-align: center;
}

.cxm-sense-on .cxm-sense-led {
    background: #3ddc84;
    box-shadow: 0 0 8px rgba(61, 220, 132, 0.8);
}

.cxm-sense-on .cxm-sense-state {
    background: rgba(61, 220, 132, 0.15);
    color: #3ddc84;
}

.cxm-sense-off {
    border-color: rgba(255, 77, 94, 0.7);
    background: rgba(255, 77, 94, 0.08);
}

.cxm-sense-off .cxm-sense-led {
    background: #ff4d5e;
    box-shadow: 0 0 8px rgba(255, 77, 94, 0.9);
}

.cxm-sense-off .cxm-sense-state {
    background: rgba(255, 77, 94, 0.18);
    color: #ff4d5e;
}
</style>
