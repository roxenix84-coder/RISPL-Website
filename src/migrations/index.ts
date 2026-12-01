import * as migration_20261201_112750_initial from './20261201_112750_initial';
import * as migration_20261201_125157_copy_slots from './20261201_125157_copy_slots';
import * as migration_20261201_134226_copy_slots_optional_section from './20261201_134226_copy_slots_optional_section';

export const migrations = [
  {
    up: migration_20261201_112750_initial.up,
    down: migration_20261201_112750_initial.down,
    name: '20261201_112750_initial',
  },
  {
    up: migration_20261201_125157_copy_slots.up,
    down: migration_20261201_125157_copy_slots.down,
    name: '20261201_125157_copy_slots',
  },
  {
    up: migration_20261201_134226_copy_slots_optional_section.up,
    down: migration_20261201_134226_copy_slots_optional_section.down,
    name: '20261201_134226_copy_slots_optional_section'
  },
];
