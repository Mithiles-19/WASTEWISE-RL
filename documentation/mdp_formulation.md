# WASTEWISE-RL: Markov Decision Process (MDP) Formulation

## 1. Mathematical MDP Tuple

The waste collection problem is formalized as a discrete-time, finite-horizon Markov Decision Process:
$$\mathcal{M} = \langle \mathcal{S}, \mathcal{A}, \mathcal{P}, \mathcal{R}, \gamma_{\text{discount}}, T \rangle$$

---

## 2. State Space $\mathcal{S}$

To enable exact tabular Monte Carlo Reinforcement Learning without curse-of-dimensionality intractability, the state space is discretized into a finite compact representation.

### 2.1 State Components
A state $s \in \mathcal{S}$ is an ordered 7-tuple:
$$s = (b_1, b_2, b_3, b_4, b_5, l_{\text{truck}}, \tau_{\text{step}})$$

Where:
1. $b_i \in \{0, 1, 2, 3\}$ is the categorical fill tier of Bin $i \in \{A, B, C, D, E\}$:
   - **0 (Low)**: $f_i \in [0\%, 30\%)$
   - **1 (Medium)**: $f_i \in [30\%, 70\%)$
   - **2 (High)**: $f_i \in [70\%, 100\%)$
   - **3 (Overflow)**: $f_i \ge 100\%$ or active overflow $o_i > 0$
2. $l_{\text{truck}} \in \{0, 1, 2, 3, 4, 5\}$ is the current truck location:
   - $0$: Depot
   - $1$: Bin A
   - $2$: Bin B
   - $3$: Bin C
   - $4$: Bin D
   - $5$: Bin E
3. $\tau_{\text{step}} \in \{0, 1, \dots, 11\}$ is the elapsed simulation hour ($T=12$ total hours).

### 2.2 Cardinality Calculation
The total number of unique states $|\mathcal{S}|$ is:
$$|\mathcal{S}| = \underbrace{4^5}_{\text{5 Bins}} \times \underbrace{6}_{\text{Locations}} \times \underbrace{12}_{\text{Time Steps}} = 1,024 \times 72 = 73,728 \text{ states}$$

### 2.3 Bijective Encoding Scheme
Each discrete state tuple maps bijectively to a single integer index $I(s) \in [0, 73727]$ using mixed-radix base arithmetic:
$$I(s) = \left(\sum_{k=1}^5 b_k \cdot 4^{k-1}\right) \times (6 \times 12) + l_{\text{truck}} \times 12 + \tau_{\text{step}}$$

This guarantees:
- Fast constant-time $O(1)$ table indexing for Q-tables $\mathbf{Q} \in \mathbb{R}^{73728 \times 6}$.
- Total memory footprint: $73,728 \times 6 \times 8 \text{ bytes} \approx 3.54 \text{ MB}$, well within CPU L3 cache and RAM.

---

## 3. Action Space $\mathcal{A}$

The action space consists of 6 discrete actions representing destination choices:
$$\mathcal{A} = \{0, 1, 2, 3, 4, 5\}$$
- $a = 0$: Visit / Return to Depot
- $a = 1$: Visit Bin A
- $a = 2$: Visit Bin B
- $a = 3$: Visit Bin C
- $a = 4$: Visit Bin D
- $a = 5$: Visit Bin E

### 3.1 Action Feasibility and Masking
- At any time $t < T-1$, all 6 actions are feasible.
- Remaining at the current location ($a_t = l_{\text{truck}}$) corresponds to an idle/waiting step.
- Infeasible or redundant actions (e.g. visiting a nearly empty bin) are discouraged via environment reward shaping rather than hard-coded heuristics, preserving learning optimality.

---

## 4. Transition Dynamics $\mathcal{P}(s' \mid s, a)$

The state transition decomposes into:
1. **Deterministic Truck Movement**:
   $$l_{\text{truck}}' = a, \quad \tau_{\text{step}}' = \tau_{\text{step}} + 1$$
2. **Stochastic Bin Fill Evolution**:
   $$b_i' = \text{discretize}\left(f_i' \mid f_i, a\right)$$
   Where $f_i' = \min(C_{\max}, \max(0, f_i \cdot \mathbb{I}(a \neq i) + \Delta f_i))$.
   Because $\Delta f_i$ follows continuous probability densities, the transition matrix is continuous in reality but induces discrete transition probabilities $\mathcal{P}_{s, s'}^a$ over categorical tiers.

---

## 5. Discount Factor & Horizon

- **Horizon**: Finite horizon $T = 12$ steps.
- **Discount Factor**: $\gamma_{\text{discount}} = 0.99$ (or $\gamma_{\text{discount}} = 1.0$ for undiscounted total daily cost minimization).
- **Episodic Return**:
  $$G_t = \sum_{k=0}^{T-1-t} \gamma^k R_{t+k}$$
