# Jose Sanchez Gonzalez

I build robot perception, control, and simulation. M.S. in Artificial Intelligence, Oregon State University.

[Portfolio](https://jose-sanchez-portfolio-com.vercel.app/) · [Résumé](https://jose-sanchez-portfolio-com.vercel.app/resume.pdf) · [LinkedIn](https://www.linkedin.com/in/jose-j-sanchez-gonzalez/)

### Robotics

| Project | Description | Tools |
| --- | --- | --- |
| [Humanoid Locomotion](https://github.com/joses2017smjh/bhl-robustness-ladder) | Walking policies trained in Isaac Lab and tested in MuJoCo. Randomized training cut simulated falls from 77/360 to 0/360. | PPO, Isaac Lab, MuJoCo |
| [Humanoid Navigation](https://github.com/joses2017smjh/bhl-robustness-ladder/blob/main/docs/RANDOM_MAZE.md) | Lidar mapping and A\* planning over a learned gait. 12/12 new mazes in simulation, using the simulator's pose. | MuJoCo, LiDAR, A\* |
| [Language-Guided Manipulation](https://github.com/joses2017smjh/bhl-robustness-ladder/blob/main/docs/WAITER_PROGRAM.md) | A humanoid picks, carries, and delivers from a written instruction. 76/100 in simulation, with standing assistance. | SmolVLA, imitation learning |
| [Humanoid VR Teleoperation](https://github.com/joses2017smjh/quest-vr-teleop) | Quest controllers drive the arms of the Berkeley Humanoid Lite I built. | WebXR, inverse kinematics, SocketCAN |
| [Vision-Guided Pruning](https://github.com/joses2017smjh/isaac-sim-pruning-workflow) | A simulated UR5e tracks a branch and releases it only after its checks pass. | Isaac Sim, OpenCV, RGB-D |
| [Garment Folding](https://github.com/joses2017smjh/IsaacSimFolding) | A vision-language-action policy for two arms, with paired policy tests. | Isaac Sim, SmolVLA |

### Perception and AI software

| Project | Description | Tools |
| --- | --- | --- |
| [SPUR Metric Depth](https://github.com/joses2017smjh/spur-depth-service) | Multi-view depth for thin branches. 4.45 ± 0.57 cm trunk error on synthetic orchards. | PyTorch, DINOv2, ONNX Runtime |
| [MetaNaviT](https://github.com/joses2017smjh/MetaNavT) | Hybrid search with cited answers, live on AWS. I extended a six-person capstone on my own. | FastAPI, pgvector, AWS |
| [Agentic Soccer MCP](https://github.com/joses2017smjh/Agentic-Soccer-Match-Prediction-MCP) | Match forecasts from an agent that shows its tool calls, with a 1,520-match backtest. | LangGraph, MCP, XGBoost |
