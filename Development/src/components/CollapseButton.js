import { IconButton } from '@mui/material';
import KeyboardArrowDownIcon from '@mui/icons-material/KeyboardArrowDown';
import KeyboardArrowLeftIcon from '@mui/icons-material/KeyboardArrowLeft';
import KeyboardArrowRightIcon from '@mui/icons-material/KeyboardArrowRight';
import KeyboardArrowUpIcon from '@mui/icons-material/KeyboardArrowUp';

const CollapseButton = ({
    onClick,
    isExpanded,
    direction = 'vertical',
    title,
    style,
}) => (
    <IconButton size="small" title={title} onClick={onClick} style={style}>
        {direction === 'horizontal' ? (
            isExpanded ? (
                <KeyboardArrowLeftIcon />
            ) : (
                <KeyboardArrowRightIcon />
            )
        ) : isExpanded ? (
            <KeyboardArrowUpIcon />
        ) : (
            <KeyboardArrowDownIcon />
        )}
    </IconButton>
);

export default CollapseButton;
