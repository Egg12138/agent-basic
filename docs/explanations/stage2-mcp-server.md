# 阶段二原理：本地 MCP Server

MCP 的作用不是替代模型，而是把“你的程序能提供什么能力”标准化。

在这个项目里，MCP Server 负责暴露三种能力：

1. `tools`: 会产生动作或计算
2. `resources`: 可被读取的上下文
3. `prompts`: 可复用的提示模板

## 为什么用 stdio

MCP 官方规范明确把 `stdio` 作为标准传输之一，并且说明本地场景下客户端会把服务端作为子进程拉起，然后通过 `stdin/stdout` 交换 JSON-RPC 消息。这个模式最适合初学者，因为：

- 本地可运行
- 不需要先处理 HTTP 部署
- 最贴近“编辑器/桌面客户端启动本地工具进程”的真实场景

## 为什么要做状态管理

很多教程只给你一个“计算器 tool”，那不足以理解真正的 server 设计。

这个项目会加入一个简单但完整的状态层：

- notes
- todos
- event log
- stats

这些状态会被工具修改，也会被资源读取。这样你可以理解：

- 工具适合写操作
- 资源适合读操作
- prompts 可以把资源组织成更适合模型消费的输入

## 协议层和业务层分离

实现时会刻意分成两层：

1. `state store`
2. `MCP bindings`

前者负责领域状态和持久化，后者负责把这些能力映射到 MCP 的 tools/resources/prompts 上。

这样设计的好处是：

- 更容易测试
- 更容易扩展到 HTTP transport
- 更容易替换业务逻辑而不动协议接线

## 为什么同时保留 `stdio server` 和 `InMemoryTransport demo`

真实部署形态是 `stdio server`，所以项目里保留了 `npm run mcp:server`。  
但在教学和自动验证阶段，`InMemoryTransport` 更稳定，因为它把注意力集中在协议对象和业务逻辑，而不是子进程生命周期或宿主环境的 I/O 差异。

因此这个仓库同时提供两条路径：

- `mcp:server`：真实本地服务端入口
- `mcp:demo`：确定性验证 tools/resources/prompts/state 的教学演示
