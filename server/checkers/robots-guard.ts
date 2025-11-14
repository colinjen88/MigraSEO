import robotsParser from "robots-parser";

/**
 * robots.txt 規則檢查模組
 */
export class RobotsGuard {
  private robots: any;
  private userAgent: string;

  constructor(robotsTxtUrl: string, userAgent: string = "SiteMigrationChecker") {
    this.userAgent = userAgent;
    this.robots = null;
  }

  /**
   * 靜態工廠方法:創建並初始化 RobotsGuard
   */
  static async create(robotsTxtUrl: string, userAgent?: string): Promise<RobotsGuard> {
    const guard = new RobotsGuard(robotsTxtUrl, userAgent);
    await guard.initialize(robotsTxtUrl);
    return guard;
  }

  /**
   * 初始化並載入 robots.txt
   */
  async initialize(robotsTxtUrl: string): Promise<void> {
    try {
      const response = await fetch(robotsTxtUrl);
      if (!response.ok) {
        console.warn(`Failed to fetch robots.txt: ${response.status}`);
        return;
      }

      const content = await response.text();
      this.robots = robotsParser(robotsTxtUrl, content);
    } catch (error) {
      console.warn(`Failed to load robots.txt:`, error);
    }
  }

  /**
   * 檢查 URL 是否被 robots.txt 封鎖
   */
  isBlocked(url: string): boolean {
    if (!this.robots) {
      return false; // 如果無法載入 robots.txt,預設不封鎖
    }

    return !this.robots.isAllowed(url, this.userAgent);
  }
}
