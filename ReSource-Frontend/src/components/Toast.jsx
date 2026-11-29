import { HugeiconsIcon } from '@hugeicons/react';
import { CheckmarkCircle02Icon, CancelCircleIcon, AlertCircleIcon } from '@hugeicons/core-free-icons';

const Toast = ({ message, type }) => {
    return (
        <div className={`toast toast--${type}`}>
            {type === "error" &&
                <HugeiconsIcon
                    icon={CancelCircleIcon}
                    color="currentColor"
                    strokeWidth="2"
                    className="hugeicons-icon"
                />
            }
            {type === "success" &&
                <HugeiconsIcon
                    icon={CheckmarkCircle02Icon}
                    color="currentColor"
                    strokeWidth="2"
                    className="hugeicons-icon"
                />
            }
            {!type &&
                <HugeiconsIcon
                    icon={AlertCircleIcon}
                    color="currentColor"
                    strokeWidth="2"
                    className="hugeicons-icon"
                />
            }
            {message}
        </div>
    );
};

export default Toast;