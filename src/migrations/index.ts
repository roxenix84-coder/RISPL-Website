import * as migration_20261201_112750_initial from './20261201_112750_initial';

export const migrations = [
  {
    up: migration_20261201_112750_initial.up,
    down: migration_20261201_112750_initial.down,
    name: '20261201_112750_initial'
  },
];
