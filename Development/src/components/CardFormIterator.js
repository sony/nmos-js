import React, { Children, cloneElement, isValidElement } from 'react';
import PropTypes from 'prop-types';
import { Card, CardContent, Grid } from '@mui/material';
import makeStyles from '@mui/styles/makeStyles';
import { useArrayInput, useSourceContext } from 'react-admin';

// the cards do not grow, so they take their width from the inputs
const useStyles = makeStyles(theme => ({
    input: {
        width: theme.spacing(32),
    },
}));

// Derived from react-admin component
export const CardFormIterator = ({ children }) => {
    const classes = useStyles();
    const { fields } = useArrayInput();
    // the inputs are given their whole source, since they do not read the
    // SourceContext as react-admin inputs do
    const source = useSourceContext().getSource('');
    // the legs are never added, removed or reordered, so they are keyed by
    // index; the field ids change whenever the form is reset, which would
    // remount the inputs
    return (
        <Grid container spacing={2}>
            {fields.map((field, index) => (
                <Grid item sm key={index} style={{ flexGrow: 0 }}>
                    <Card elevation={3}>
                        <CardContent>
                            {Children.map(children, input =>
                                isValidElement(input) && input.props.source
                                    ? cloneElement(input, {
                                          source: `${source}.${index}.${input.props.source}`,
                                          label:
                                              input.props.label ||
                                              input.props.source,
                                          className: classes.input,
                                      })
                                    : input
                            )}
                        </CardContent>
                    </Card>
                </Grid>
            ))}
        </Grid>
    );
};

CardFormIterator.propTypes = {
    children: PropTypes.node,
};

export default CardFormIterator;
