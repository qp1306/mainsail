import { describe, expect, it } from 'vitest'
import { splitList } from '@/components/mixins/cxm'

describe('splitList', () => {
    it('reads OrcaSlicer JSON lists', () => {
        expect(splitList('["PLA","PLA","PETG"]')).toEqual(['PLA', 'PLA', 'PETG'])
    })

    it('reads ";" lists and arrays', () => {
        expect(splitList('PLA;PETG')).toEqual(['PLA', 'PETG'])
        expect(splitList(['ABS'])).toEqual(['ABS'])
    })

    it('gives nothing for empty values', () => {
        expect(splitList(undefined)).toEqual([])
        expect(splitList('')).toEqual([])
    })
})
