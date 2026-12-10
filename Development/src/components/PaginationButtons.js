import React from 'react';
import {
    ChevronLeft,
    ChevronRight,
    FirstPage,
    LastPage,
} from '@mui/icons-material';
import { Button } from '@mui/material';
import { includes, keys } from 'lodash';

const components = {
    prev: ChevronLeft,
    next: ChevronRight,
    last: LastPage,
    first: FirstPage,
};

export const PaginationButton = ({
    pagination,
    disabled,
    nextPage,
    rel,
    label = rel,
}) => {
    rel.toLowerCase();
    const buttons = keys(pagination);

    const enabled = (() => {
        if (disabled) return false;
        return includes(buttons, rel);
    })();

    const getIcon = label => {
        const ButtonIcon = components[label];
        return <ButtonIcon style={{ transform: 'rotate(270deg)' }} />;
    };

    return (
        <Button
            color="inherit"
            onClick={() => nextPage(rel)}
            disabled={!enabled}
            name={rel}
        >
            {getIcon(rel)}
            {label}
        </Button>
    );
};

const PaginationButtons = props => (
    <>
        <PaginationButton rel="first" {...props} />
        <PaginationButton rel="prev" {...props} />
        <PaginationButton rel="next" {...props} />
        <PaginationButton rel="last" {...props} />
    </>
);

export default PaginationButtons;
