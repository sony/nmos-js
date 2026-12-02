import React, { Children, cloneElement, isValidElement } from 'react';
import PropTypes from 'prop-types';
import { Card, CardContent, Grid } from '@mui/material';
import makeStyles from '@mui/styles/makeStyles';

// the cards do not grow, so they take their width from the inputs
const useStyles = makeStyles(theme => ({
    input: {
        width: theme.spacing(32),
    },
}));

// Derived from react-admin component
export const CardFormIterator = ({ children, fields, source }) => {
    const classes = useStyles();
    return fields ? (
        <Grid container spacing={2}>
            {fields.map((field, index) => (
                <Grid item sm key={field.id} style={{ flexGrow: 0 }}>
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
    ) : null;
};

CardFormIterator.propTypes = {
    children: PropTypes.node,
    fields: PropTypes.array,
    source: PropTypes.string,
};

export default CardFormIterator;
