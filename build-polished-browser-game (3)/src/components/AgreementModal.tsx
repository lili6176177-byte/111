import { useState } from 'react';
import { X, AlertTriangle, CheckCircle, FileText, Shield } from 'lucide-react';
import './AgreementModal.css';

interface AgreementModalProps {
  onClose: () => void;
  onAgree: () => void;
  type: 'upload' | 'producer' | 'custom';
}

export const AgreementModal = ({ onClose, onAgree, type }: AgreementModalProps) => {
  const [checked, setChecked] = useState(false);
  const [step, setStep] = useState(1);

  const uploadTerms = [
    {
      title: '原创性声明',
      content: '本人保证上传的音乐作品为本人独立创作或已获得合法授权，不侵犯任何第三方的著作权、邻接权及其他合法权益。'
    },
    {
      title: '授权范围',
      content: '本人授权本平台对上传作品进行展示、推广、传播及必要的格式转换，授权期限与作品在平台存续期间一致。'
    },
    {
      title: '责任承担',
      content: '如因上传作品引发任何版权纠纷或法律争议，由本人承担全部法律责任，并赔偿因此给平台造成的损失。'
    },
    {
      title: '平台权利',
      content: '平台有权对涉嫌侵权的作品进行下架处理，无需事先通知上传者。如涉及严重侵权，平台有权封禁账号并保留追究权利。'
    }
  ];

  const producerTerms = [
    {
      title: '制作人资质',
      content: '本人具备音乐制作的专业能力，能够独立完成或协作完成音乐作品的创作、编曲、混音等工作。'
    },
    {
      title: '作品交付',
      content: '本人承诺按约定时间和质量标准完成定制订单，如因个人原因导致延期或质量不达标，同意按平台规则处理。'
    },
    {
      title: '收益结算',
      content: '本人同意平台的分成比例及结算规则，收益将在订单完成后按约定时间结算至指定账户。'
    },
    {
      title: '争议处理',
      content: '如因作品质量或版权等问题与客户产生争议，同意接受平台的仲裁调解，调解结果对双方具有约束力。'
    }
  ];

  const terms = type === 'producer' ? producerTerms : uploadTerms;

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="agreement-modal" onClick={e => e.stopPropagation()}>
        <div className="agreement-header">
          <Shield size={28} className="shield-icon" />
          <h2>{type === 'producer' ? '制作人入驻协议' : '作品上传协议'}</h2>
          <button className="close-btn" onClick={onClose}>
            <X size={20} />
          </button>
        </div>

        <div className="agreement-content">
          {step === 1 ? (
            <>
              <div className="agreement-notice">
                <AlertTriangle size={20} />
                <p>请仔细阅读以下条款，确认无误后勾选同意方可继续操作</p>
              </div>

              <div className="terms-list">
                {terms.map((term, index) => (
                  <div key={index} className="term-item">
                    <div className="term-header">
                      <FileText size={16} />
                      <h4>{term.title}</h4>
                    </div>
                    <p className="term-content">{term.content}</p>
                  </div>
                ))}
              </div>

              <div className="agreement-check">
                <label className="check-label">
                  <input 
                    type="checkbox" 
                    checked={checked}
                    onChange={(e) => setChecked(e.target.checked)}
                  />
                  <span className="check-custom">
                    {checked && <CheckCircle size={16} />}
                  </span>
                  <span className="check-text">
                    我已仔细阅读并完全同意以上条款，承诺所填信息真实有效，
                    愿意承担因提供虚假信息或侵犯他人权益而产生的一切法律责任
                  </span>
                </label>
              </div>
            </>
          ) : (
            <div className="agreement-success">
              <CheckCircle size={64} className="success-icon" />
              <h3>协议签署成功</h3>
              <p>您已同意相关协议，现在可以{type === 'producer' ? '开始接单' : '上传作品'}了</p>
            </div>
          )}
        </div>

        <div className="agreement-footer">
          {step === 1 ? (
            <>
              <button className="btn-cancel" onClick={onClose}>
                取消
              </button>
              <button 
                className="btn-confirm"
                disabled={!checked}
                onClick={() => {
                  setStep(2);
                  setTimeout(() => {
                    onAgree();
                    onClose();
                  }, 1500);
                }}
              >
                确认同意
              </button>
            </>
          ) : (
            <button className="btn-confirm" onClick={onClose}>
              知道了
            </button>
          )}
        </div>

        <div className="agreement-tips">
          <p>💡 提示：本协议具有法律效力，请认真阅读。如有疑问，请咨询法律专业人士。</p>
        </div>
      </div>
    </div>
  );
};
