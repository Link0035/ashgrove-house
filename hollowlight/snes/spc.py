"""A small assembler for the SPC700, the sound processor: only what sound.spc needs. assemble(text, origin, names) -> bytes, labels."""
import re
A = {  # mnemonic: {operand shape: opcode}; d = direct page, ! = absolute, # = number
 'mov': {'a,#': 0xe8, 'a,d': 0xe4, 'a,d+x': 0xf4, 'a,!': 0xe5, 'a,!+x': 0xf5, 'a,!+y': 0xf6, 'a,[d]+y': 0xf7, 'x,#': 0xcd, 'x,d': 0xf8, 'y,#': 0x8d, 'y,d': 0xeb, 'y,d+x': 0xfb, 'd,a': 0xc4, 'd+x,a': 0xd4, '!+x,a': 0xd5, '!+y,a': 0xd6, '[d]+y,a': 0xd7, 'd,x': 0xd8, 'd,y': 0xcb, 'd+x,y': 0xdb, 'd,#': 0x8f, 'd,d': 0xfa, 'a,x': 0x7d, 'a,y': 0xdd, 'x,a': 0x5d, 'y,a': 0xfd, 'sp,x': 0xbd},
 'adc': {'a,#': 0x88, 'a,d': 0x84, 'a,d+x': 0x94}, 'sbc': {'a,#': 0xa8, 'a,d': 0xa4, 'a,d+x': 0xb4}, 'cmp': {'a,#': 0x68, 'a,d': 0x64, 'a,d+x': 0x74, 'x,#': 0xc8, 'x,d': 0x3e, 'y,#': 0xad, 'd,#': 0x78},
 'and': {'a,#': 0x28, 'a,d': 0x24, 'd,#': 0x38}, 'or': {'a,#': 0x08, 'a,d': 0x04, 'a,d+x': 0x14, 'd,#': 0x18}, 'eor': {'a,#': 0x48, 'a,d': 0x44},
 'inc': {'a': 0xbc, 'x': 0x3d, 'y': 0xfc, 'd': 0xab, 'd+x': 0xbb}, 'dec': {'a': 0x9c, 'x': 0x1d, 'y': 0xdc, 'd': 0x8b, 'd+x': 0x9b},
 'asl': {'a': 0x1c}, 'lsr': {'a': 0x5c}, 'xcn': {'a': 0x9f}, 'mul': {'ya': 0xcf}, 'push': {'a': 0x2d, 'x': 0x4d, 'y': 0x6d}, 'pop': {'a': 0xae, 'x': 0xce, 'y': 0xee},
 'call': {'!': 0x3f}, 'jmp': {'!': 0x5f}, 'ret': {'': 0x6f}, 'clrc': {'': 0x60}, 'setc': {'': 0x80}, 'clrp': {'': 0x20}, 'di': {'': 0xc0}}
B = dict(bra=0x2f, beq=0xf0, bne=0xd0, bcs=0xb0, bcc=0x90, bmi=0x30, bpl=0x10)
def operand(s):
    """-> shape, the expression in it or None"""
    if s in ('a', 'x', 'y', 'ya', 'sp'): return s, None
    for rx, shape in ((r'#(.+)', '#'), (r'\[(.+)\]\+y', '[d]+y'), (r'!(.+)\+x', '!+x'), (r'!(.+)\+y', '!+y'), (r'!(.+)', '!'), (r'(.+)\+x', 'd+x'), (r'(.+)', 'd')):
        m = re.fullmatch(rx, s)
        if m: return shape, m[1]
def assemble(text, origin, names):
    names = dict(names); rows = []; at = origin; scope = ''
    for n, line in enumerate(text.split('\n'), 1):
        line = line.split(';')[0].strip()
        m = re.match(r'(@?\w+):\s*(.*)', line)
        if m:
            k = m[1]
            if k[0] == '@': k = scope + k
            else: scope = k
            assert k not in names, f'{n}: {k} twice'; names[k] = at; line = m[2]
        if not line: continue
        if '=' in line: k, v = line.split('='); names[k.strip()] = eval(v.replace('$', '0x'), {}, names); continue
        op, _, rest = line.partition(' '); ops = [o.strip() for o in rest.split(',')] if rest.strip() else []
        if op == '.byte': rows.append((n, at, 'byte', ops, scope)); at += len(ops); continue
        if op in B or op == 'dbnz': size = 3 if op == 'dbnz' else 2; rows.append((n, at, op, ops, scope)); at += size; continue
        p = [operand(o) for o in ops]; shape = ','.join(q[0] for q in p); assert op in A and shape in A[op], f'line {n}: {line} ({shape})'
        args = [q for q in p if q[1]]; rows.append((n, at, A[op][shape], args, scope)); at += 1 + sum(2 if q[0][0] == '!' else 1 for q in args)
    out = bytearray()
    def value(e, scope):
        e = re.sub(r'@\w+', lambda m: f"N['{scope}{m[0]}']", e).replace('$', '0x'); return eval(e, {'N': names}, names)
    def near(e, scope, end, n): d = value(e, scope) - end; assert -128 <= d < 128, f'line {n}: too far ({d})'; return d & 255
    for n, at, op, args, scope in rows:
        assert len(out) == at - origin, n
        if op == 'byte': out += bytes(value(a, scope) & 255 for a in args)
        elif op == 'dbnz': out += bytes([0x6e, value(args[0], scope), near(args[1], scope, at + 3, n)])
        elif op in B: out += bytes([B[op], near(args[0], scope, at + 2, n)])
        else:
            out.append(op)
            for shape, e in reversed(args):             # the source comes first in memory
                v = value(e, scope)
                if shape[0] == '!': out += bytes([v & 255, v >> 8])
                else: assert -128 <= v < 256, f'line {n}: {e} = {v}'; out.append(v & 255)
    return bytes(out), names
