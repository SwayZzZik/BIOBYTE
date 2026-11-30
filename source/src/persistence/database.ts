import Dexie, { type Table } from 'dexie'
import { createDevSave, devDatabaseName, isDevMode } from './dev-save'
import { blankSave, type Save } from './schema'

export class LabDatabase extends Dexie {
  state!: Table<{ id: 'main'; save: Save }, 'main'>

  constructor(name = 'biobyte-local-v1', private readonly initialSave: Save = blankSave) {
    super(name)
    this.version(1).stores({ state: '&id' })
  }

  async read() {
    return (await this.state.get('main'))?.save ?? this.initialSave
  }

  async update(change: (existing: Save) => Save) {
    return this.transaction('rw', this.state, async () => {
      const existing = await this.read()
      const updated = change(existing)
      if (updated === existing) return existing
      const save = { ...updated, revision: existing.revision + 1 }
      await this.state.put({ id: 'main', save })
      return save
    })
  }
}

export const database = isDevMode ? new LabDatabase(devDatabaseName, createDevSave()) : new LabDatabase()
