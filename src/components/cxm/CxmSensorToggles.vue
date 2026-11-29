<template>
    <div v-if="available" class="cxm-sense">
        <span
            :class="['cxm-sense-live', { 'cxm-sense-live-on': cxmSensor === 'PRESSED' }]"
            :title="'Carriage switch reads: ' + (cxmSensor === 'PRESSED' ? 'hotend on' : 'empty')">
            {{ cxmSensor === 'PRESSED' ? 'SWITCH: ON' : 'SWITCH: EMPTY' }}
        </span>
        <div
            :class="['cxm-sense-item', { 'cxm-sense-off': !changesOn }]"
            :title="
                changesOn
                    ? 'Pick-up / drop-off check ON: a missed pick-up or drop-off stops before anything moves'
                    : 'Pick-up / drop-off check OFF: tool changes are not checked, watch them'
            ">
            <span class="cxm-sense-lbl">Pick-up check</span>
            <v-switch
                :input-value="changesOn"
                :disabled="busy"
                color="#ff8a1f"
                inset
                dense
                hide-details
                class="cxm-sense-switch"
                @change="toggle('CHANGES', $event)" />
        </div>
        <div
            :class="['cxm-sense-item', { 'cxm-sense-off': !runoutOn }]"
            :title="
                runoutOn
                    ? 'Runout ON: the print pauses if the switch releases mid-print'
                    : 'Runout OFF: running out of filament will not pause the print'
            ">
            <span class="cxm-sense-lbl">Runout</span>
            <v-switch
                :input-value="runoutOn"
                color="#ff8a1f"
                inset
                dense
                hide-details
                class="cxm-sense-switch"
                @change="toggle('RUNOUT', $event)" />
        </div>
    </div>
</template>

<script lang="ts">
// CXM carriage switch on/off, for the Cockpit tab bar: two saved settings
// (CXM_SENSOR CHANGES= / RUNOUT=, CXM.cfg v1.23+). The live state comes from _CXM_STATE
// (sensor_off / runout_off), which CXM sets at start from CXM_variables.cfg, so the
// switches always show what Klipper is really doing. A label turns red while its check is off.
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
        this.$store.dispatch('printer/sendGcode', `CXM_SENSOR ${name}=${on ? 1 : 0}`)
    }
}
</script>

<style scoped>
.cxm-sense {
    display: flex;
    align-items: center;
    gap: 14px;
    margin-left: auto;
    padding: 0 6px 4px 18px;
    flex-shrink: 0;
}

.cxm-sense-live {
    font-size: 10px;
    font-weight: 700;
    letter-spacing: 1px;
    color: #8a94a8;
    white-space: nowrap;
}

.cxm-sense-live-on {
    color: #ff8a1f;
}

.cxm-sense-item {
    display: flex;
    align-items: center;
    gap: 6px;
}

.cxm-sense-lbl {
    font-family: 'Rajdhani', 'Avenir Next Condensed', 'Barlow Condensed', 'Arial Narrow', sans-serif;
    font-size: 15px;
    font-weight: 700;
    letter-spacing: 1.5px;
    text-transform: uppercase;
    color: #c9d1e0;
    white-space: nowrap;
}

.cxm-sense-off .cxm-sense-lbl {
    color: #ff4d5e;
}

.cxm-sense-switch {
    margin-top: 0;
    padding-top: 0;
}

.cxm-sense-switch ::v-deep .v-input--selection-controls__input {
    margin-right: 0;
}
</style>
