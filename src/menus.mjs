const command = (label, name, key) => ({ label, command: name, key });
const action = (label, name, key) => ({ label, action: name, key });
const group = (label, items, key) => ({ label, items, key });
const unavailable = (label, key) => ({ label, key, unavailable: true });

export const distributionFields = {
  normPdf: [['x'], ['μ', '0'], ['σ', '1']],
  normCdf: [['Lower bound', '-∞'], ['Upper bound'], ['μ', '0'], ['σ', '1']],
  invNorm: [['Area'], ['μ', '0'], ['σ', '1']],
  zInterval_1Prop: [['Successes'], ['Sample size'], ['Confidence level', '0.95']],
  binomPdf: [['Number of trials'], ['Probability of success'], ['x', '']],
  binomCdf: [['Number of trials'], ['Probability of success'], ['Lower bound', ''], ['Upper bound', '']],
  invBinom: [['Cumulative probability'], ['Number of trials'], ['Probability of success']],
  invBinomN: [['Cumulative probability'], ['Probability of success'], ['Number of successes']],
};
const distributions = group('Distributions', [
  action('Normal Pdf…', 'distribution:normPdf', '1'), action('Normal Cdf…', 'distribution:normCdf', '2'),
  action('Inverse Normal…', 'distribution:invNorm', '3'),
  unavailable('t Pdf…', '4'), unavailable('t Cdf…', '5'), unavailable('Inverse t…', '6'),
  unavailable('χ² Pdf…', '7'), unavailable('χ² Cdf…', '8'), unavailable('Inverse χ²…', '9'),
  action('Binomial Pdf…', 'distribution:binomPdf', 'A'), action('Binomial Cdf…', 'distribution:binomCdf', 'B'),
  action('Inverse Binomial…', 'distribution:invBinom', 'C'), action('Inverse Binomial N…', 'distribution:invBinomN', 'D'),
  unavailable('F Pdf…', 'E'), unavailable('F Cdf…', 'F'), unavailable('Inverse F…', 'G'),
  unavailable('Geometric Pdf…', 'H'), unavailable('Geometric Cdf…', 'I'),
  unavailable('Poisson Pdf…', 'J'), unavailable('Poisson Cdf…', 'K'),
], '5');

export const calculatorMenu = [
  group('Actions', [
    action('Define', 'emit:Define ', '1'), action('Delete Variable', 'template:delete-variable'),
    action('Clear History', 'clear'), action('Undo Clear History', 'undo')
  ], '1'),
  group('Number', [
    action('Convert to Decimal', 'convert-decimal', '1'), unavailable('Approximate to Fraction', '2'),
    command('Factor', 'factor', '3'), command('Least Common Multiple', 'lcm', '4'), command('Greatest Common Divisor', 'gcd', '5'),
    unavailable('Remainder', '6'), unavailable('Fraction Tools', '7'), group('Number Tools', [
      command('Round', 'round'), command('Floor', 'floor'), command('Ceiling', 'ceiling'),
    ], '8'), unavailable('Complex Number Tools', '9'),
  ], '2'),
  group('Algebra', [
    command('Solve', 'solve', '1'), command('Factor', 'factor', '2'), command('Expand', 'expand', '3'),
    command('Zeros', 'zeros', '4'), command('Complete the Square', 'completeSquare', '5'), command('Numerical Solve', 'nSolve', '6'),
    group('Solve System of Equations', [action('Solve System', 'solve-system', '1'), action('Solve Linear System', 'linear-system', '2')], '7'),
    group('Polynomial Tools', [
      command('Polynomial Roots', 'polyRoots'), command('Polynomial Coefficients', 'polyCoeffs'),
      command('Polynomial Degree', 'polyDegree'), command('Polynomial Evaluation', 'polyEval'),
      command('Polynomial Quotient', 'polyQuotient'), command('Polynomial Remainder', 'polyRemainder'),
    ], '8'),
    unavailable('Fraction Tools', '9'), unavailable('Convert Expression', 'A'), unavailable('Trigonometry', 'B'),
    group('Complex', [command('Solve', 'cSolve'), command('Zeros', 'cZeros'), command('Polynomial Roots', 'cPolyRoots')], 'C'),
    unavailable('Extract', 'D'),
  ], '3'),
  group('Calculus', [
    action('Derivative', 'template:derivative', '1'), action('Derivative at a Point', 'template:point-derivative', '2'),
    action('Integral', 'template:definite', '3'), command('Limit', 'limit', '4'), action('Sum', 'template:sum', '5'), action('Product', 'template:product', '6'),
    command('Function Minimum', 'fMin', '7'), command('Function Maximum', 'fMax', '8'), command('Tangent Line', 'tangentLine', '9'),
    command('Normal Line', 'normalLine', 'A'), unavailable('Arc Length', 'B'), unavailable('Series', 'C'),
    unavailable('Differential Equation Solver', 'D'), unavailable('Implicit Differentiation', 'E'), group('Numerical Calculations', [
      command('Numerical Derivative', 'nDerivative'), command('Numerical Integral', 'nInt'),
      command('Numerical Function Minimum', 'nfMin'), command('Numerical Function Maximum', 'nfMax'),
    ], 'F'),
  ], '4'),
  group('Probability', [
    action('Factorial', 'emit:!', '1'), command('Permutations', 'nPr', '2'), command('Combinations', 'nCr', '3'),
    group('Random', [
      command('Number', 'rand'), command('Integer', 'randInt'), command('Normal', 'randNorm'), command('Binomial', 'randBin'),
    ], '4'), distributions,
  ], '5'),
  group('Statistics', [
    unavailable('Stat Calculations', '1'), unavailable('Stat Results', '2'),
    group('List Math', [
      command('Mean', 'mean'), command('Median', 'median'), command('Sum', 'sum'), command('Product', 'product'),
      command('Sample Standard Deviation', 'stDevSamp'), command('Population Standard Deviation', 'stDevPop'),
      command('Sample Variance', 'varSamp'), command('Population Variance', 'varPop'),
    ], '3'),
    unavailable('List Operations', '4'), distributions,
    group('Confidence Intervals', [
      unavailable('z Interval', '1'), unavailable('t Interval', '2'), unavailable('2-Sample z Interval', '3'),
      unavailable('2-Sample t Interval', '4'), action('1-Prop z Interval', 'distribution:zInterval_1Prop', '5'),
      unavailable('2-Prop z Interval', '6'),
    ], '6'), unavailable('Stat Tests', '7'),
  ], '6'),
  group('Matrix & Vector', [
    action('Create', 'template:matrix', '1'),
    action('Transpose', 'emit:ᵀ', '2'), command('Determinant', 'det', '3'),
    command('Row-Echelon Form', 'ref', '4'), command('Reduced Row-Echelon Form', 'rref', '5'),
    command('Simultaneous', 'simult', '6'), command('Identity', 'identity'),
    command('Dot Product', 'dotP'), command('Cross Product', 'crossP'),
    command('Norm', 'norm'), command('Unit Vector', 'unitV'),
  ], '7'),
  unavailable('Finance', '8'), unavailable('Functions & Programs', '9'),
];

const graphSettings = [
  action('Window Settings…', 'graph-window', '1'), unavailable('Zoom - Box', '2'),
  action('Zoom - In', 'zoom:in', '3'), action('Zoom - Out', 'zoom:out', '4'),
  action('Zoom - Standard', 'graph-standard', '5'), unavailable('Zoom - Quadrant 1', '6'), unavailable('Zoom - User', '7'),
  action('Zoom - Trig', 'zoom:trig', '8'), unavailable('Zoom - Data', '9'), action('Zoom - Fit', 'graph-fit', 'A'),
];
export const graphAnalysis = [
  action('Zero', 'graph:zero', '1'), action('Minimum', 'graph:minimum', '2'),
  action('Maximum', 'graph:maximum', '3'), action('Intersection', 'graph:intersection', '4'),
  action('Inflection', 'graph:inflection', '5'), action('dy/dx', 'graph:slope', '6'),
  action('Integral', 'graph:integral', '7'), action('Bounded Area', 'graph:area', '8'), unavailable('Analyze Conics', '9'),
];
export const graphMenu = [
  unavailable('Actions', '1'), unavailable('View', '2'),
  group('Graph Entry/Edit', [action('Function', 'graph-entry', '1')], '3'),
  group('Window / Zoom', graphSettings, '4'), group('Trace', [action('Graph Trace', 'graph-trace', '1')], '5'),
  group('Analyze Graph', graphAnalysis, '6'), group('Table', [action('Split-screen Table', 'graph-table', '1')], '7'),
  unavailable('Geometry', '8'), action('Settings…', 'settings', '9'),
];

export const insertMenu = [
  action('Calculator', 'addPage', 'A'), action('Graphs', 'addGraph', 'B'),
  action('Lists & Spreadsheet', 'addSheet'), action('Data & Statistics', 'addData'), action('Python', 'addPython'), action('Problem', 'addProblem'),
];

export const documentMenu = [
  action('New Document', 'new'), action('Open Document…', 'open'), action('Save Document…', 'save'),
  group('Insert', insertMenu), action('Document Settings…', 'settings'),
];

export const trigMenu = ['sin', 'cos', 'tan', 'arcsin', 'arccos', 'arctan', 'sinh', 'cosh', 'tanh']
  .map(name => command(name, name));
export const inequalityMenu = ['=', '≠', '<', '≤', '>', '≥'].map(symbol => action(symbol, 'emit:' + symbol));
export const templateMenu = [
  ['Fraction', 'fraction'], ['Power', 'power'], ['Square Root', 'sqrt'], ['Nth Root', 'root'],
  ['Exponential', 'exponential'], ['Logarithm with Base', 'log-base'], ['Piecewise', 'piecewise'],
  ['System of Equations', 'system'], ['Absolute Value', 'absolute'],
  ['2 × 2 Matrix', 'matrix'], ['List', 'list'], ['First Derivative', 'derivative'],
  ['Sum', 'sum'], ['Product', 'product'], ['Second Derivative', 'second-derivative'], ['Nth Derivative', 'nth-derivative'],
  ['Definite Integral', 'definite'], ['Indefinite Integral', 'integral'], ['Limit', 'limit'],
].map(([label, icon]) => ({ label, icon, action: icon === 'system' ? 'solve-system' : 'template:' + (icon === 'power' ? 'power-base' : icon) }));
export const symbolMenu = ['π', 'e', 'i', '∞', 'β', '°', '!', '→', '|', 'ᵀ'].map(symbol => action(symbol, 'emit:' + symbol));

// The desktop guide and TI classroom screenshots establish the numbered categories.
// Use the eGuide inventories for leaves whose accelerators vary between versions.
export const sheetMenu = [
  group('Actions', [
    unavailable('Move Column', '1'), unavailable('Resize', '2'),
    group('Select', [
      action('Select Row', 'sheet-select-row', '1'), action('Select Column', 'sheet-select-column', '2'),
      unavailable('Select Range', '3'),
    ], '3'),
    action('Go To', 'sheet-goto', '4'), action('Recalculate', 'sheet-recalculate', '5'), action('Sort', 'sheet-sort', '6'),
  ], '1'),
  group('Insert', [unavailable('Insert Cell', '1'), unavailable('Insert Row', '2'), unavailable('Insert Column', '3')], '2'),
  group('Data', [
    unavailable('Generate Sequence', '1'),
    group('Data Capture', [unavailable('Automatic'), unavailable('Manual')], '2'),
    action('Fill', 'sheet-fill', '3'), action('Clear Data', 'sheet-clear', '4'),
    group('Random', [
      command('Number', 'rand'), command('Integer', 'randInt'), command('Normal', 'randNorm'), command('Binomial', 'randBin'),
    ], '5'),
    group('List Math', [
      command('Mean', 'mean'), command('Median', 'median'), command('Sum', 'sum'), command('Product', 'product'),
      command('Sample Standard Deviation', 'stDevSamp'), command('Population Standard Deviation', 'stDevPop'),
    ], '6'),
    unavailable('List Operations', '7'),
    action('Summary Plot', 'sheet-summary', '8'), action('Quick Graph', 'sheet-quick', '9'),
  ], '3'),
  group('Statistics', [
    group('Stat Calculations', [
      action('One-Variable Statistics', 'sheet-stat:one', '1'),
      action('Two-Variable Statistics', 'sheet-stat:two', '2'),
      action('Linear Regression (mx+b)', 'sheet-stat:linear-mx', '3'),
      action('Linear Regression (a+bx)', 'sheet-stat:linear-ab', '4'),
      ...['Median-Median Line', 'Quadratic Regression', 'Cubic Regression', 'Quartic Regression',
        'Power Regression', 'Exponential Regression', 'Logarithmic Regression', 'Sinusoidal Regression',
        'Logistic Regression (d=0)', 'Logistic Regression (d≠0)', 'Multiple Linear Regression']
        .map(label => unavailable(label)),
    ], '1'),
    group('Distributions', distributions.items.map(({ label, action: route, unavailable: inactive }) =>
      inactive ? unavailable(label) : action(label, route)), '2'),
    group('Confidence Intervals', [
      ...['z Interval', 't Interval', '2-Sample z Interval', '2-Sample t Interval'].map(label => unavailable(label)),
      unavailable('1-Prop z Interval'),
      ...['2-Prop z Interval', 'Linear Reg t Intervals', 'Multiple Reg Intervals'].map(label => unavailable(label)),
    ], '3'),
    group('Stat Tests', ['z Test', 't Test', '2-Sample z Test', '2-Sample t Test', '1-Prop z Test',
      '2-Prop z Test', 'χ² GOF', 'χ² 2-way Test', '2-Sample F Test', 'Linear Reg t Test',
      'Multiple Reg Tests', 'ANOVA', 'ANOVA2-Way'].map(label => unavailable(label)), '4'),
  ], '4'),
  group('Table', ['Switch to Function Table', 'Select Function', 'Edit Function Table Settings',
    'Delete Column', 'Edit Function Expression'].map(label => unavailable(label)), '5'),
];
