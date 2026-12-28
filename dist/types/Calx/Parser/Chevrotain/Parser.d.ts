import { Lexer, CstParser, ParserMethod, CstNode } from 'chevrotain';
declare const CalxLexer: Lexer;
declare class CalxParser extends CstParser {
    expression: ParserMethod<unknown[], CstNode>;
    arrayFormula: ParserMethod<unknown[], CstNode>;
    comparisonExpression: ParserMethod<unknown[], CstNode>;
    additionExpression: ParserMethod<unknown[], CstNode>;
    concatenationExpression: ParserMethod<unknown[], CstNode>;
    multiplicationExpression: ParserMethod<unknown[], CstNode>;
    exponentiationExpression: ParserMethod<unknown[], CstNode>;
    unaryExpression: ParserMethod<unknown[], CstNode>;
    atomicExpression: ParserMethod<unknown[], CstNode>;
    ifFunctionCall: ParserMethod<unknown[], CstNode>;
    functionCall: ParserMethod<unknown[], CstNode>;
    ifErrorFunctionCall: ParserMethod<unknown[], CstNode>;
    ifsFunctionCall: ParserMethod<unknown[], CstNode>;
    switchFunctionCall: ParserMethod<unknown[], CstNode>;
    arrayExpression: ParserMethod<unknown[], CstNode>;
    arrayRow: ParserMethod<unknown[], CstNode>;
    cache: {
        comparisonExpression: boolean;
        atomicExpression: boolean;
    };
    constructor();
    parse(inputText: string): CstNode;
}
export { CalxLexer, CalxParser };
