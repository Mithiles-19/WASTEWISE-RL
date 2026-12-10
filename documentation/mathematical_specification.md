# WASTEWISE-RL: Mathematical Simulation Specification

## 1. Graph Formulation of Urban Topology

Let the synthetic city be modeled as an undirected, connected, weighted graph:
$$G = (V, E, W)$$

Where:
- $V = \{v_0, v_1, v_2, v_3, v_4, v_5\}$ represents urban locations:
  - $v_0$: Central Waste Collection Depot
  - $v_1$: Bin A (Residential District)
  - $v_2$: Bin B (Commercial / Shopping District)
  - $v_3$: Bin C (Healthcare / Hospital District)
  - $v_4$: Bin D (Educational / School District)
  - $v_5$: Bin E (Recreational / Public Park District)
- $E \subset V \times V$ is the set of traversable urban road segments.
- $W: E \to \mathbb{R}^+$ assigns Euclidean or road network travel distances $d(u, v)$ in kilometers.

The shortest path metric between any pair of vertices $(u, v) \in V \times V$ is defined as:
$$D(u, v) = \min_{p \in \mathcal{P}_{uv}} \sum_{e \in p} W(e)$$
Where $\mathcal{P}_{uv}$ is the set of all simple paths between $u$ and $v$. The all-pairs distance matrix is denoted:
$$\mathbf{D} \in \mathbb{R}^{6 \times 6}, \quad \mathbf{D}_{ij} = D(v_i, v_j)$$

---

## 2. Waste Bin Dynamics

Each waste bin $i \in \{1, 2, 3, 4, 5\}$ has a maximum capacity $C_i^{\max} = 100.0$ units.

### 2.1 State Variables
At discrete simulation step $t \in \{0, 1, \dots, T-1\}$:
- $f_i(t) \in [0, C_i^{\max}]$: Current stored waste volume.
- $o_i(t) \in \mathbb{R}_{\ge 0}$: Instantaneous overflow volume generated during step $t$.
- $p_i \in [1.0, 3.0]$: Environmental priority weight:
  - Residential (A): $p_A = 1.0$
  - Shopping (B): $p_B = 1.2$
  - Hospital (C): $p_C = 2.5$ (High hygiene/biohazard priority)
  - School (D): $p_D = 1.5$
  - Park (E): $p_E = 1.1$

### 2.2 Stochastic Waste Generation
At step $t$, waste increment $\Delta f_i(t)$ is drawn from a profile-specific stochastic distribution:
$$\Delta f_i(t) \sim \mathcal{D}_i(t, \text{day\_type}, \xi)$$

Where $\mathcal{D}_i$ is defined as:
1. **Bin A (Residential)**:
   $$\Delta f_A(t) = \max\left(0, \mathcal{N}\left(\mu_A(t), \sigma_A^2\right)\right), \quad \mu_A(t) = \bar{\mu}_A \left[1 + 0.3 \sin\left(\frac{2\pi t}{12}\right)\right]$$
   With $\bar{\mu}_A = 6.0$, $\sigma_A = 1.5$.
2. **Bin B (Shopping District)**:
   $$\Delta f_B(t) = \max\left(0, \mathcal{N}\left(\mu_B(t), \sigma_B^2\right)\right), \quad \mu_B(t) = \bar{\mu}_B \cdot \left[0.6 + 0.8 \frac{t}{T}\right]$$
   With $\bar{\mu}_B = 14.0$, $\sigma_B = 3.0$.
3. **Bin C (Hospital Area)**:
   $$\Delta f_C(t) = \max\left(0, \mathcal{N}\left(11.0, 2.0^2\right)\right)$$
4. **Bin D (School Area)**:
   $$\Delta f_D(t) = \begin{cases} \max\left(0, \mathcal{N}\left(9.0, 2.0^2\right)\right) & \text{if weekday and } 1 \le t \le 8 \\ \max\left(0, \mathcal{N}\left(1.0, 0.5^2\right)\right) & \text{otherwise} \end{cases}$$
5. **Bin E (Public Park)**:
   $$\Delta f_E(t) = \max\left(0, \mathcal{N}\left(\mu_E \cdot \zeta_{\text{env}}, \sigma_E^2\right)\right)$$
   Where $\zeta_{\text{env}} = 2.0$ on weekends/festivals and $1.0$ on normal days, with $\mu_E = 7.0, \sigma_E = 3.5$.

### 2.3 Volume Update and Overflow Conservation
When truck collects bin $i$ at step $t$, collected volume is:
$$c_i(t) = f_i(t)$$
Then bin fill level resets: $f_i^+(t) = 0$. For unvisited bins: $c_i(t) = 0$ and $f_i^+(t) = f_i(t)$.

New waste is generated, resulting in unconstrained level:
$$\tilde{f}_i(t+1) = f_i^+(t) + \Delta f_i(t)$$

Physical capping and overflow calculation:
$$f_i(t+1) = \min\left(C_i^{\max}, \tilde{f}_i(t+1)\right)$$
$$o_i(t) = \max\left(0, \tilde{f}_i(t+1) - C_i^{\max}\right)$$

---

## 3. Garbage Truck Kinematics & Resource Model

### 3.1 Kinematics
- Current location node: $L(t) \in V$.
- When action $a_t = j$ is taken:
  - New location: $L(t+1) = v_j$.
  - Traversing distance: $d_t = \mathbf{D}_{L(t), j}$.
  - Travel time: $\tau_t = d_t / v_{\text{avg}} + \tau_{\text{service}} \cdot \mathbb{I}(j \in \{1,\dots,5\})$.
  - Time budget remaining: $H(t+1) = H(t) - 1$ (discretized to 1 step per action).

### 3.2 Fuel Consumption
Fuel consumption during step $t$:
$$F_t = \kappa_{\text{travel}} \cdot d_t + \kappa_{\text{idle}} \cdot \tau_{\text{service}} \cdot \mathbb{I}(j \in \{1,\dots,5\})$$
Where $\kappa_{\text{travel}} = 0.35\text{ liters/km}$ and $\kappa_{\text{idle}} = 0.10\text{ liters/collection}$.

---

## 4. Multi-Objective Reward Calibration

The scalar reward at step $t$ is defined as:
$$R_t = -\alpha \cdot O_t - \beta \cdot F_t - \gamma \cdot W_t + \delta \cdot C_t$$

Where:
- $O_t = \sum_{i=1}^5 p_i \cdot o_i(t)$ : Priority-weighted overflow penalty.
- $F_t = d_t$ : Travel distance / fuel consumption penalty.
- $W_t = \mathbb{I}(c_i(t) < 0.30 \cdot C_i^{\max})$ : Penalty for premature collection of nearly empty bins.
- $C_t = \sum_{i=1}^5 p_i \cdot c_i(t)$ : Priority-weighted volume collected.

### 4.1 Weight Justification & Normalization
To prevent any single objective from dominating the tabular Q-function:
- $\alpha = 2.0$: High penalty for hazardous/unsanitary overflow ($10$ units overflow with $p_C=2.5 \implies -50.0$).
- $\beta = 0.5$: Moderate penalty for distance ($10\text{ km} \implies -5.0$).
- $\gamma = 15.0$: Flat penalty for wasting truck transit to visit an empty bin.
- $\delta = 0.4$: Positive reinforcement for productive collections ($60$ units collected with $p_A=1.0 \implies +24.0$).
- Expected net step reward ranges stably within $[-60.0, +35.0]$.
