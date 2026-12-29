/**
 * Utility class for converting between Excel serial dates and JavaScript Date objects
 */
export declare class DateUtil {
    /**
     * Excel epoch: December 30, 1899 (UTC)
     * Excel uses this as day 0 for date serial numbers
     */
    private static readonly EXCEL_EPOCH;
    private static readonly MS_PER_DAY;
    /**
     * Convert Excel serial date number to JavaScript Date object (UTC)
     * @param serialDate Excel serial date number (days since Dec 30, 1899)
     * @returns JavaScript Date object in UTC
     */
    static serialToDate(serialDate: number): Date;
    /**
     * Convert JavaScript Date object to Excel serial date number (using UTC)
     * @param date JavaScript Date object
     * @returns Excel serial date number (days since Dec 30, 1899)
     */
    static dateToSerial(date: Date): number;
    /**
     * Check if a value is a valid Excel serial date
     * @param value Value to check
     * @returns True if value is a valid serial date number
     */
    static isValidSerialDate(value: any): boolean;
    /**
     * Create Excel serial date from date components (UTC)
     * @param year Full year (e.g., 2024)
     * @param month Month (1-12)
     * @param day Day of month (1-31)
     * @returns Excel serial date number
     */
    static fromComponents(year: number, month: number, day: number): number;
    /**
     * Get date components from Excel serial date (UTC)
     * @param serialDate Excel serial date number
     * @returns Object with year, month (1-12), day, weekday (0-6, Sunday=0)
     */
    static toComponents(serialDate: number): {
        year: number;
        month: number;
        day: number;
        weekday: number;
        hours: number;
        minutes: number;
        seconds: number;
    };
    /**
     * Format Excel serial date as ISO string (YYYY-MM-DD)
     * @param serialDate Excel serial date number
     * @returns ISO date string
     */
    static toISOString(serialDate: number): string;
    /**
     * Parse ISO date string (YYYY-MM-DD) to Excel serial date
     * @param isoString ISO date string
     * @returns Excel serial date number
     */
    static fromISOString(isoString: string): number;
    /**
     * Get current date as Excel serial date (UTC)
     * @returns Excel serial date number for today
     */
    static today(): number;
    /**
     * Get current date and time as Excel serial date (with fractional day) (UTC)
     * @returns Excel serial date number for now (includes time as fraction)
     */
    static now(): number;
}
