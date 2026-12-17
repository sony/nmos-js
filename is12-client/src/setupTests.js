// the tree's zoom needs SVG layout, which jsdom does not have, so the tree is
// rendered as nested lists of its node names
jest.mock('react-d3-tree', () => {
    const {createElement} = jest.requireActual('react');
    const renderTreeNode = (node, index) => createElement(
        'li',
        {key: index},
        node.name,
        node.children && createElement('ul', null, node.children.map(renderTreeNode))
    );
    return {__esModule: true, default: ({data}) => createElement('ul', null, renderTreeNode(data, 0))};
});
