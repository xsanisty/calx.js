/**
 * Groups the members of classes and interfaces in the generated definitions, which tsc writes in the order
 * of the source: fields first, with getters and setters, then the constructor, then methods.
 *
 * Private methods are written without parentheses, the source tells that they are methods.
 */
const fs = require('fs');
const path = require('path');
const ts = require('typescript');

const TYPES = path.join(__dirname, '../dist/types');
const SOURCE = path.join(__dirname, '../src');

const parse = (file, text) => ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true);

const isStatic = member => (ts.getCombinedModifierFlags(member) & ts.ModifierFlags.Static) !== 0;

/** Names of the methods in the source of a definition, as Class.method */
function findMethods(file) {
    const sourceFile = path.join(SOURCE, path.relative(TYPES, file).replace(/\.d\.ts$/, '.ts'));
    const methods = new Set();

    parse(sourceFile, fs.readFileSync(sourceFile, 'utf8')).forEachChild(node => {
        if (!ts.isClassDeclaration(node)) return;
        node.members.filter(ts.isMethodDeclaration).forEach(({ name }) => {
            methods.add(`${node.name.text}.${name.getText()}`);
        });
    });

    return methods;
}

function getGroup(member, methods) {
    if (ts.isConstructorDeclaration(member) || ts.isConstructSignatureDeclaration(member)) return 2;
    const isMethod = ts.isMethodDeclaration(member) || ts.isMethodSignature(member) ||
        ts.isCallSignatureDeclaration(member) ||
        (member.name && methods.has(`${member.parent.name.text}.${member.name.getText()}`));

    if (isMethod) {
        return isStatic(member) ? 3 : 4;
    }
    return isStatic(member) ? 0 : 1;
}

/** Start and end of a member, with the comments that belong to it */
function getRange(member, text) {
    const leading = ts.getLeadingCommentRanges(text, member.pos) || [];
    const trailing = ts.getTrailingCommentRanges(text, member.end) || [];
    // A comment on the line where the previous member ends belongs to that one
    const own = leading.filter(comment => text.slice(member.pos, comment.pos).includes('\n'));

    return {
        start: own.length ? own[0].pos : member.getStart(),
        end: trailing.length ? trailing[trailing.length - 1].end : member.end
    };
}

function groupMembers(text, file) {
    const source = parse(file, text);
    const methods = findMethods(file);
    const changes = [];

    (function visit(node) {
        if ((ts.isClassDeclaration(node) || ts.isInterfaceDeclaration(node)) && node.members.length > 1) {
            const members = node.members.map(member => ({ ...getRange(member, text), group: getGroup(member, methods) }));
            const sorted = [...members].sort((a, b) => a.group - b.group);

            // Replace each member with the one that takes its place, the space in between is kept
            members.forEach(({ start, end }, i) => {
                changes.push({ start, end, text: text.slice(sorted[i].start, sorted[i].end) });
            });
            return;
        }
        ts.forEachChild(node, visit);
    })(source);

    return changes.reverse().reduce((result, change) =>
        result.slice(0, change.start) + change.text + result.slice(change.end), text);
}

function findFiles(directory) {
    return fs.readdirSync(directory, { withFileTypes: true }).flatMap(entry => {
        const file = path.join(directory, entry.name);
        return entry.isDirectory() ? findFiles(file) : file.endsWith('.d.ts') ? [file] : [];
    });
}

// Nothing in the public definitions uses these, and they would need Chevrotain to be installed
fs.rmSync(path.join(TYPES, 'Calx/Parser/Chevrotain'), { recursive: true, force: true });

findFiles(TYPES).forEach(file => {
    const text = fs.readFileSync(file, 'utf8');
    const grouped = groupMembers(text, file);
    if (grouped !== text) fs.writeFileSync(file, grouped);
});
