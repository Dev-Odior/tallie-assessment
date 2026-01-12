class DefaultData {
  constructor(private readonly models = {}) {}

  public async runDataMigration() {
    try {
      await this.migrateDefault();
    } catch (error) {
      console.log(error);
    }
  }

  private async migrateDefault() {}
}

export default new DefaultData();
