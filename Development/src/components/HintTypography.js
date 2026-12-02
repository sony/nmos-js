import { forwardRef } from 'react';
import { Typography } from '@mui/material';

import withStyles from '@mui/styles/withStyles';

export const InlineTypography = forwardRef(({ style, ...props }, ref) => (
    <Typography style={{ display: 'inline', ...style }} {...props} ref={ref} />
));

export const hintStyle = theme => ({
    textDecorationLine: 'underline',
    textDecorationStyle: 'dotted',
    textDecorationColor: theme.palette.text.disabled,
});

const HintTypography = withStyles(theme => ({
    root: hintStyle(theme),
}))(InlineTypography);

export default HintTypography;
