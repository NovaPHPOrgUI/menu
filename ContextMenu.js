// MDUI右键菜单组件 - 基于dropdown
class ContextMenu {
    constructor() {
        this.dropdown = null;
        this.containerId = null;
        this.currentActions = null;
    }

    /**
     * 显示MDUI下拉菜单
     * @param {Object} options - {x, y, actions}
     */
    show(options) {
        this.hide();
        this.currentActions = options.actions;
        const num = Math.floor(1000 + Math.random() * 9000);
        this.containerId = "#contextMenuTrigger"+num

        // 创建触发按钮和下拉菜单
        const menuHtml = `
            <div id="contextMenuTrigger${num}" class="contextMenuTrigger" style="position:fixed; left:${options.x}px; top:${options.y}px; width:1px; height:1px; opacity:1;">
                <mdui-dropdown id="contextDropdown" trigger="manual" placement="bottom-start">
                 <mdui-button slot="trigger" style="opacity: 0;width:1px; height:1px; "></mdui-button>
                    <mdui-menu>
                        ${this.buildMenuItems(options.actions)}
                    </mdui-menu>
                </mdui-dropdown>
            </div>
        `;
        
        $('body').append(menuHtml);
        this.dropdown = $('#contextDropdown')[0];
        
        // 绑定菜单事件
        this.bindMenuEvents();
        
        // 立即显示菜单
        this.dropdown.open = true;
    }

    /**
     * 构建MDUI菜单项 - 支持dropdown嵌套
     */
    buildMenuItems(actions) {
        let html = '';
        
        actions.forEach((action, index) => {
            if (action.children && action.children.length > 0) {
                // 嵌套下拉菜单
                html += `
                    <mdui-dropdown trigger="hover" placement="right-start">
                        <mdui-menu-item slot="trigger" icon="${action.icon || ''}" end-icon="keyboard_arrow_right">
                            ${action.text}
                        </mdui-menu-item>
                        <mdui-menu>
                            ${this.buildMenuItems(action.children)}
                        </mdui-menu>
                    </mdui-dropdown>
                `;
            } else {
                // 普通菜单项
                const dangerClass = action.danger ? ' class="danger-item"' : '';
                const icon = action.icon ? `icon="${action.icon}"` : '';
                
                html += `<mdui-menu-item ${icon} data-action="${action.text}"${dangerClass}>${action.text}</mdui-menu-item>`;
            }
            
            // 添加分隔线（在删除项前）
            if (index < actions.length - 1 && actions[index + 1].danger) {
                html += '<mdui-divider></mdui-divider>';
            }
        });
        
        return html;
    }

    /**
     * 绑定菜单事件
     */
    bindMenuEvents() {
        // 菜单项点击事件（使用事件委托）
        $(this.containerId).on('click', 'mdui-menu-item[data-action]', (e) => {
            const actionText = $(e.target).data('action');
            const action = this.findAction(this.currentActions, actionText);
            console.log(action,actionText)
            if (action && action.action) {
                action.action();
                this.hide();
            }
        });
    }


    /**
     * 查找动作对象
     */
    findAction(actions, text) {
        for (const action of actions) {
            if (action.text === text) return action;
            if (action.children) {
                const found = this.findAction(action.children, text);
                if (found) return found;
            }
        }
        return null;
    }

    /**
     * 隐藏菜单
     */
    hide() {
        if (this.dropdown) {
            this.dropdown.open = false;
        }

        $(".contextMenuTrigger").remove();
    }

    /**
     * 销毁组件
     */
    destroy() {
        $(document).off('.contextmenu');
        this.hide();
    }
}

// 创建全局实例
window.contextMenuInstance = new ContextMenu();

// jQuery扩展 - 提供$.menu()方法
$.menu = function(options) {
    window.contextMenuInstance.show(options);
};

// MDUI样式补充 - 危险操作样式
const style = document.createElement('style');
style.textContent = `
#contextDropdown .danger-item {
    color: rgb(var(--mdui-color-error)) !important;
}

#contextDropdown .danger-item mdui-icon {
    color: rgb(var(--mdui-color-error)) !important;
}
`;

if (!document.querySelector('style[data-context-menu-mdui]')) {
    style.setAttribute('data-context-menu-mdui', 'true');
    document.head.appendChild(style);
}