exports.shorthands = undefined;

exports.up = (pgm) => {
  pgm.createTable('permissions', {
    id: 'id',
    api_key: { type: 'varchar(255)', notNull: true },
    module: { type: 'varchar(255)', notNull: true },
    action: { type: 'varchar(255)', notNull: true },
    created_at: {
      type: 'timestamp',
      notNull: true,
      default: pgm.func('current_timestamp'),
    },
  });
  pgm.addConstraint('permissions', 'permissions_unique_key_module_action', {
    unique: ['api_key', 'module', 'action'],
  });
};

exports.down = (pgm) => {
  pgm.dropTable('permissions');
};