// Numbered routes are limited to source-confirmed accelerators.
const command = (label, name, key) => ({ label, command: name, key });
const action = (label, name, key) => ({ label, action: name, key });
const group = (label, items, key) => ({ label, items, key });

export const calculatorMenu = [
  group('Actions', [action('Clear History', 'clear'), action('Undo Clear History', 'undo')], '1'),
  group('Number', [
    action('Convert to Decimal', 'convert-decimal', '1'),
    command('Least Common Multiple', 'lcm'), command('Greatest Common Divisor', 'gcd'),
    command('Round', 'round'), command('Floor', 'floor'), command('Ceiling', 'ceiling'),
  ], '2'),
  group('Algebra', [
    command('Solve', 'solve', '1'), command('Factor', 'factor'), command('Expand', 'expand'),
    command('Zeros', 'zeros'), command('Numerical Solve', 'nSolve'),
    group('Solve System of Equations', [command('Solve System', 'solve'), command('Solve Linear System', 'linSolve')]),
    group('Polynomial Tools', [
      command('Polynomial Roots', 'polyRoots'), command('Polynomial Coefficients', 'polyCoeffs'),
      command('Polynomial Degree', 'polyDegree'), command('Polynomial Evaluation', 'polyEval'),
      command('Polynomial Quotient', 'polyQuotient'), command('Polynomial Remainder', 'polyRemainder'),
    ]),
    group('Complex', [command('Solve', 'cSolve'), command('Zeros', 'cZeros'), command('Polynomial Roots', 'cPolyRoots')]),
  ], '3'),
  group('Calculus', [command('Derivative', 'd'), command('Integral', 'integral')], '4'),
  group('Probability', [action('Factorial', 'emit:!'), command('Permutations', 'nPr'), command('Combinations', 'nCr')], '5'),
  group('Statistics', [group('List Math', [
    command('Mean', 'mean'), command('Median', 'median'), command('Sum', 'sum'), command('Product', 'product'),
    command('Sample Standard Deviation', 'stDevSamp'), command('Population Standard Deviation', 'stDevPop'),
    command('Sample Variance', 'varSamp'), command('Population Variance', 'varPop'),
  ])], '6'),
  group('Matrix & Vector', [
    command('Determinant', 'det'), action('Transpose', 'emit:ᵀ'),
    command('Row-Echelon Form', 'ref'), command('Reduced Row-Echelon Form', 'rref'),
    command('Simultaneous', 'simult'), command('Identity', 'identity'),
    command('Dot Product', 'dotP'), command('Cross Product', 'crossP'),
    command('Norm', 'norm'), command('Unit Vector', 'unitV'),
  ], '7'),
];

export const documentMenu = [
  action('New Document', 'new'), action('Open Document…', 'open'), action('Save Document…', 'save'),
  group('Insert', [action('Calculator', 'addPage'), action('Problem', 'addProblem')]),
  action('Document Settings…', 'settings'),
];

export const displayMenu = [
  action('Handheld + workspace', 'view:dual'), action('Keypad + workspace', 'view:keypad'),
  action('Handheld only', 'view:handheld'), action('Handheld preview', 'preview:handheld'),
  action('Computer preview', 'preview:computer')
];

export const trigMenu = [
  ...['sin', 'cos', 'tan', 'arcsin', 'arccos', 'arctan', 'sinh', 'cosh', 'tanh']
    .map(name => command(name, name))
];
export const inequalityMenu = ['=', '≠', '<', '≤', '>', '≥'].map(symbol => action(symbol, 'emit:' + symbol));
export const templateMenu = [
  action('Fraction', 'template:fraction'), action('Square Root', 'template:sqrt'),
  action('List', 'template:list'), action('2 × 2 Matrix', 'template:matrix'),
  command('Derivative', 'd'), command('Integral', 'integral'),
];
export const symbolMenu = ['π', 'e', 'i', '∞', '!', '→', 'ᵀ'].map(symbol => action(symbol, 'emit:' + symbol));
