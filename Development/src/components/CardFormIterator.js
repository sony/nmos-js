import React, { Children, cloneElement, isValidElement } from 'react';
import PropTypes from 'prop-types';
import { Card, CardContent, Grid } from '@mui/material';
// Derived from react-admin component
export const CardFormIterator = ({ children, fields, source }) =>
    // ArrayInput's label is absolutely positioned, and the grid's negative
    // margin would pull the card up over it. 16px matches the show view.
    fields ? (
        <Grid container spacing={2} style={{ marginTop: 16 }}>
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
                                      })
                                    : input
                            )}
                        </CardContent>
                    </Card>
                </Grid>
            ))}
        </Grid>
    ) : null;

CardFormIterator.propTypes = {
    children: PropTypes.node,
    fields: PropTypes.array,
    source: PropTypes.string,
};

export default CardFormIterator;
