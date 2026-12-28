/**
 * XLOOKUP(value, lookup_array, return_array, [if_not_found], [match_mode], [search_mode])
 * The arrays are tables, a list of rows. A result with several values is a table too
 */
export declare function xlookup(value: any, lookup: any[][], result: any[][], ifNotFound?: any, matchMode?: number, searchMode?: number): any;
/**
 * XMATCH(value, lookup_array, [match_mode], [search_mode])
 */
export declare function xmatch(value: any, lookup: any[][], matchMode?: number, searchMode?: number): any;
/**
 * RANK.EQ(number, ref, [order]), also known as RANK. Largest first, unless order is set
 */
export declare function rank(value: any, ref: any[][], order?: any): any;
/**
 * RANK.AVG(number, ref, [order]), equal numbers share the average of their ranks
 */
export declare function rankAverage(value: any, ref: any[][], order?: any): any;
